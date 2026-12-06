const { saveSchedule, deleteSchedule } = require('../services/schedules');
const express = require("express");
const { randomUUID } = require("node:crypto");
const { requireMongoReady } = require("../config/db");
const {
  MODELS_BY_RESOURCE,
  cleanDoc,
  buildIdFilter,
} = require("../models/collections");

const { authenticate, requireAdmin } = require('../middleware/auth');
const { validateResource, assertSafeObject, preventReferencedDelete } = require('../services/resourceValidation');

const RESERVED_QUERY_KEYS = new Set([
  "_sort",
  "_order",
  "_page",
  "_limit",
  "_start",
  "_end",
  "q",
]);

function coerceFilterValues(rawVal) {
  const values = Array.isArray(rawVal) ? rawVal : [rawVal];
  const expanded = [];

  for (const v of values) {
    const str = String(v);
    expanded.push(str);

    if (str === "true") expanded.push(true);
    else if (str === "false") expanded.push(false);
    else if (str === "null") expanded.push(null);
    else if (str !== "" && !Number.isNaN(Number(str))) {
      expanded.push(Number(str));
    }
  }

  return expanded.length === 1 ? expanded[0] : { $in: expanded };
}

function buildMongoQuery(queryParams) {
  const filter = {};
  for (const [key, val] of Object.entries(queryParams || {})) {
    if (RESERVED_QUERY_KEYS.has(key)) continue;
    if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(key) || (typeof val !== 'string' && !Array.isArray(val)) || (Array.isArray(val) && val.some(v => typeof v !== 'string'))) throw Object.assign(new Error('Bộ lọc không hợp lệ.'), { statusCode: 400 });
    if (val === undefined || val === "") continue;

    if (key.endsWith("_ne")) {
      const field = key.slice(0, -3);
      const coerced = coerceFilterValues(val);
      filter[field] =
        coerced && typeof coerced === "object" && coerced.$in
          ? { $nin: coerced.$in }
          : { $ne: coerced };
    } else if (key.endsWith("_like")) {
      const field = key.slice(0, -5);
      filter[field] = { $regex: String(val).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').slice(0, 200), $options: "i" };
    } else {
      filter[key] = coerceFilterValues(val);
    }
  }
  return filter;
}

function matchesSearchTerm(doc, searchTerm) {
  const needle = searchTerm.trim().toLowerCase();
  if (!needle) return true;

  const stack = [doc];
  while (stack.length) {
    const current = stack.pop();
    if (current == null) continue;
    if (typeof current === "string" || typeof current === "number" || typeof current === "boolean") {
      if (String(current).toLowerCase().includes(needle)) return true;
    } else if (Array.isArray(current)) {
      for (const item of current) stack.push(item);
    } else if (typeof current === "object") {
      for (const value of Object.values(current)) stack.push(value);
    }
  }
  return false;
}

function sortRecords(records, sortKey, order = "asc") {
  if (!sortKey) return records;
  const factor = String(order).toLowerCase() === "desc" ? -1 : 1;
  return [...records].sort((a, b) => {
    const av = a?.[sortKey];
    const bv = b?.[sortKey];
    if (av == null && bv == null) return 0;
    if (av == null) return -1 * factor;
    if (bv == null) return 1 * factor;
    if (typeof av === "number" && typeof bv === "number") {
      return (av - bv) * factor;
    }
    return String(av).localeCompare(String(bv), "vi", { sensitivity: "accent" }) * factor;
  });
}

function publicDoc(resource, doc, user) {
  const data = cleanDoc(doc);
  if (user?.role === 'admin') return data;
  for (const key of ['apiKey', 'secretKey', 'secret', 'password', 'accessToken', 'idempotencyKey']) delete data[key];
  if (resource === 'seatMaps') data.seatCatalog = (data.seatCatalog || []).map(({ heldByTicketId, ...seat }) => seat);
  if (resource === 'customerReviews') { delete data.email; delete data.phone; }
  return data;
}

function writeFilter(resource, existing) {
  const filter = { _id: existing._id };
  if (resource === 'schedules') filter.bookingRevision = existing.bookingRevision ?? { $exists: false };
  if (resource === 'vehicles') filter.schedulingRevision = existing.schedulingRevision ?? { $exists: false };
  if (resource === 'seatMaps') {
    // Recheck at write time so an administrator cannot overwrite a new hold.
    filter.seatCatalog = { $not: { $elemMatch: { status: { $in: ['holding', 'booked'] } } } };
  }
  return filter;
}

function createResourceRouter() {
  const router = express.Router();

  router.param("resource", (req, res, next, resource) => {
    const Model = Object.hasOwn(MODELS_BY_RESOURCE, resource) && MODELS_BY_RESOURCE[resource];
    if (!Model) {
      return res.status(404).json({ message: `Không tìm thấy tài nguyên: ${resource}` });
    }
    req.resourceModel = Model;
    return next();
  });

  router.use("/:resource", requireMongoReady);
  router.use('/:resource', (req, res, next) => {
    const publicRead = !['contacts', 'orders', 'payments', 'tickets'].includes(req.params.resource);
    const publicWrite = req.method === 'POST' && ['contacts', 'customerReviews'].includes(req.params.resource);
    if (req.method === 'GET' && publicRead) return req.get('Authorization') ? authenticate(req, res, next) : next();
    if (publicWrite) return req.get('Authorization') ? authenticate(req, res, next) : next();
    return authenticate(req, res, () => requireAdmin(req, res, next));
  });


  router.get("/:resource", async (req, res) => {
    try {
      const Model = req.resourceModel;
      const mongoFilter = buildMongoQuery(req.query);
      if (req.params.resource === 'customerReviews' && req.authUser?.role !== 'admin') mongoFilter.approved = true;
      const rawDocs = await Model.find(mongoFilter).lean();
      let items = rawDocs.map(doc => publicDoc(req.params.resource, doc, req.authUser));

      if (typeof req.query.q === "string" && req.query.q.trim()) {
        items = items.filter((item) => matchesSearchTerm(item, req.query.q));
      }

      if (typeof req.query._sort === "string" && req.query._sort.trim()) {
        items = sortRecords(items, req.query._sort.trim(), req.query._order);
      }

      const totalCount = items.length;
      const hasPage = req.query._page !== undefined;
      const hasLimit = req.query._limit !== undefined;
      const hasStart = req.query._start !== undefined;
      const hasEnd = req.query._end !== undefined;

      if (hasPage || hasLimit || hasStart || hasEnd) {
        res.set("X-Total-Count", String(totalCount));
        res.set("Access-Control-Expose-Headers", "X-Total-Count");
      }

      if (hasPage || hasLimit) {
        const page = Math.max(1, Number.parseInt(req.query._page, 10) || 1);
        const limit = Math.max(1, Number.parseInt(req.query._limit, 10) || 10);
        const startIndex = (page - 1) * limit;
        items = items.slice(startIndex, startIndex + limit);
      } else if (hasStart || hasEnd) {
        const start = Math.max(0, Number.parseInt(req.query._start, 10) || 0);
        const end =
          req.query._end !== undefined
            ? Number.parseInt(req.query._end, 10)
            : totalCount;
        items = items.slice(start, Number.isFinite(end) ? end : totalCount);
      }

      return res.json(items);
    } catch (error) {
      if (!error.statusCode) console.error(`[Resource GET ${req.params.resource}]`, error);
      if (error.statusCode) return res.status(error.statusCode).json({ message: error.message });
      return res.status(500).json({ message: "Không thể tải dữ liệu." });
    }
  });

  router.get("/:resource/:id", async (req, res) => {
    try {
      const Model = req.resourceModel;
      const doc = await Model.findOne(buildIdFilter(req.params.id)).lean();
      if (!doc) {
        return res.status(404).json({});
      }
      if (req.params.resource === 'customerReviews' && req.authUser?.role !== 'admin' && !doc.approved) return res.status(404).json({ message: 'Không tìm thấy đánh giá.' });
      return res.json(publicDoc(req.params.resource, doc, req.authUser));
    } catch (error) {
      if (!error.statusCode) console.error(`[Resource GET ONE ${req.params.resource}]`, error);
      if (error.statusCode) return res.status(error.statusCode).json({ message: error.message });
      return res.status(500).json({ message: "Không thể tải bản ghi." });
    }
  });

  router.post("/:resource", async (req, res) => {
    try {
      const Model = req.resourceModel;
      const payload = req.body && typeof req.body === "object" ? { ...req.body } : {};
      delete payload._id;

      if (payload.id === undefined || payload.id === null || payload.id === "") {
        payload.id = randomUUID();
      }

      if (req.params.resource === 'customerReviews' || req.params.resource === 'contacts') {
        if (req.authUser?.role !== 'admin') {
          const allowed = req.params.resource === 'contacts' ? ['name', 'fullName', 'phone', 'email', 'message', 'content', 'subject'] : ['name', 'fullName', 'rating', 'comment', 'content', 'title', 'email', 'phone'];
          for (const key of Object.keys(payload)) if (!allowed.includes(key)) delete payload[key];
          payload.id = randomUUID();
          payload.isVisible = false;
          payload.approved = false;
          payload.status = 'pending';
          payload.createdAt = new Date().toISOString();
        }
      }
      if (req.params.resource === 'schedules') return res.status(201).json(await saveSchedule(payload));
      await validateResource(req.params.resource, payload);
      if (await Model.exists(buildIdFilter(payload.id))) return res.status(409).json({ message: 'Mã bản ghi đã tồn tại.' });
      const created = await Model.create(payload);
      return res.status(201).json(cleanDoc(created));
    } catch (error) {
      if (!error.statusCode) console.error(`[Resource POST ${req.params.resource}]`, error);
      if (error.statusCode) return res.status(error.statusCode).json({ message: error.message });
      return res.status(500).json({ message: "Không thể tạo bản ghi mới." });
    }
  });

  router.put("/:resource/:id", async (req, res) => {
    try {
      const Model = req.resourceModel;
      const existing = await Model.findOne(buildIdFilter(req.params.id)).lean();
      if (!existing) {
        return res.status(404).json({});
      }

      const payload = req.body && typeof req.body === "object" ? { ...req.body } : {};
      delete payload._id;
      payload.id = existing.id;

      if (req.params.resource === 'schedules') return res.json(await saveSchedule(payload, req.params.id, true));
      await validateResource(req.params.resource, payload, existing);
      const updated = await Model.findOneAndReplace(
        writeFilter(req.params.resource, existing),
        payload,
        { returnDocument: 'after' }
      ).lean();
      if (!updated) return res.status(409).json({ message: 'Dữ liệu vừa thay đổi. Vui lòng tải lại trước khi lưu.' });
      return res.json(cleanDoc(updated));
    } catch (error) {
      if (!error.statusCode) console.error(`[Resource PUT ${req.params.resource}]`, error);
      if (error.statusCode) return res.status(error.statusCode).json({ message: error.message });
      return res.status(500).json({ message: "Không thể cập nhật bản ghi." });
    }
  });

  router.patch("/:resource/:id", async (req, res) => {
    try {
      const Model = req.resourceModel;
      const payload = req.body && typeof req.body === "object" ? { ...req.body } : {};
      delete payload._id;
      delete payload.id;

      assertSafeObject(payload);
      const existing = await Model.findOne(buildIdFilter(req.params.id)).lean();
      if (!existing) return res.status(404).json({ message: 'Không tìm thấy bản ghi.' });
      if (req.params.resource === 'schedules') return res.json(await saveSchedule(payload, req.params.id));
      await validateResource(req.params.resource, { ...existing, ...payload }, existing);
      const updated = await Model.findOneAndUpdate(
        writeFilter(req.params.resource, existing),
        { $set: payload },
        { returnDocument: 'after' }
      ).lean();

      if (!updated) {
        return res.status(409).json({ message: 'Dữ liệu vừa thay đổi. Vui lòng tải lại trước khi lưu.' });
      }

      return res.json(cleanDoc(updated));
    } catch (error) {
      if (!error.statusCode) console.error(`[Resource PATCH ${req.params.resource}]`, error);
      if (error.statusCode) return res.status(error.statusCode).json({ message: error.message });
      return res.status(500).json({ message: "Không thể cập nhật bản ghi." });
    }
  });

  router.delete("/:resource/:id", async (req, res) => {
    try {
      const Model = req.resourceModel;
      const existing = await Model.findOne(buildIdFilter(req.params.id)).lean();
      if (!existing) return res.status(404).json({ message: 'Không tìm thấy bản ghi.' });
      if (req.params.resource === 'schedules') { await deleteSchedule(req.params.id); return res.status(204).end(); }
      await preventReferencedDelete(req.params.resource, existing);
      const deleted = await Model.findOneAndDelete(writeFilter(req.params.resource, existing)).lean();
      if (!deleted) {
        return res.status(404).json({});
      }
      return res.json({});
    } catch (error) {
      if (!error.statusCode) console.error(`[Resource DELETE ${req.params.resource}]`, error);
      if (error.statusCode) return res.status(error.statusCode).json({ message: error.message });
      return res.status(500).json({ message: "Không thể xóa bản ghi." });
    }
  });

  return router;
}

module.exports = { createResourceRouter };

import limousine from "../assets/img/NHA-XE-NGUYEN-KIM.jpg";
import dalat from "../assets/img/Da-lat.png";
import vungtau from "../assets/img/Vung-tau.png";
import nhatrang from "../assets/img/Nha-trang.png";
import hanoi from "../assets/img/Ha-noi.png";
import bus from "../assets/img/nha-xe-futa-ha-son.jpg";
import saigon from "../assets/img/Sai-gon.jpg";
import station from "../assets/img/Mien-dong-moi.png";
export function articleImage(slug: string) {
  if (slug.includes("da-lat")) return dalat;
  if (slug.includes("vung-tau")) return vungtau;
  if (slug.includes("nha-trang")) return nhatrang;
  if (slug.includes("sa-pa")) return bus;
  if (slug.includes("ha-noi")) return hanoi;
  if (slug.includes("limousine")) return limousine;
  if (slug.includes("ben-xe")) return station;
  if (slug.includes("can-tho")) return saigon;
  return bus;
}

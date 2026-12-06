export type Station = {
  id: string | number;
  stations_name: string;
  location: string;
  status?: string;
};
export type Company = { id: string | number; name: string; status?: string };
export type Vehicle = {
  id: string | number;
  name: string;
  plate: string;
  companyId: string | number;
  seatCount: number;
  status?: string;
};
export type Route = {
  id: string | number;
  name: string;
  fromStationId: string | number;
  toStationId: string | number;
  fromStation?: string;
  toStation?: string;
  distance: number;
  estimatedTime: string;
  price: number;
  image?: string;
  status?: string;
};

import { useLocation } from 'react-router-dom';
import TripSearch from './TripSearch';
export default function Ticket() { const location = useLocation(); return <TripSearch key={location.search} />; }

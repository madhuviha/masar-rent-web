import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';

export const STATUS_COLOR = { rented: '#1F1B4D', available: '#0B6B3C', maintenance: '#8A6500', overdue: '#A32D2D' };

function icon(car, status, selected) {
  return L.divIcon({
    className: `car-marker${selected ? ' selected' : ''}${car.blocked ? ' blocked' : ''}`,
    html: `<span style="background:${STATUS_COLOR[status]}">${car.plate}</span>`,
    iconSize: null,
  });
}

function FlyTo({ car }) {
  const map = useMap();
  useEffect(() => { if (car) map.flyTo([car.lat, car.lng], 13, { duration: 0.6 }); }, [car, map]);
  return null;
}

export default function FleetMap({ cars, statusOf = (c) => c.status, selectedId, onSelect, height = 340 }) {
  const selected = cars.find((c) => c.id === selectedId);
  return (
    <MapContainer center={[25.25, 51.5]} zoom={10} style={{ height, borderRadius: 10 }} scrollWheelZoom={false}>
      <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      {cars.map((car) => (
        <Marker key={car.id} position={[car.lat, car.lng]} icon={icon(car, statusOf(car), car.id === selectedId)}
          eventHandlers={{ click: () => onSelect?.(car.id) }}>
          <Popup>
            <b>{car.make} {car.model}</b> · {car.plate}<br />
            {car.speed} km/h · fuel {car.fuel}%
          </Popup>
        </Marker>
      ))}
      <FlyTo car={selected} />
    </MapContainer>
  );
}

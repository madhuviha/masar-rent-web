// Sample data for the first version of the dashboard.
// Later this comes from the Masar Rent backend and Traccar.

export const cars = [
  { id: 1, name: 'Land Cruiser', plate: '7742', status: 'rented', lat: 25.2854, lng: 51.531, speed: 64, fuel: 72, odometer: 48210 },
  { id: 2, name: 'Nissan Patrol', plate: '120', status: 'available', lat: 25.3205, lng: 51.5121, speed: 0, fuel: 95, odometer: 22140 },
  { id: 3, name: 'Toyota Yaris', plate: '309', status: 'overdue', lat: 25.2609, lng: 51.5651, speed: 0, fuel: 31, odometer: 61802 },
  { id: 4, name: 'Nissan Sunny', plate: '551', status: 'rented', lat: 24.9909, lng: 51.5493, speed: 98, fuel: 48, odometer: 39950 },
  { id: 5, name: 'Hyundai Elantra', plate: '884', status: 'available', lat: 25.3548, lng: 51.4398, speed: 0, fuel: 88, odometer: 15320 },
  { id: 6, name: 'Kia Sportage', plate: '216', status: 'maintenance', lat: 25.2048, lng: 51.4836, speed: 0, fuel: 54, odometer: 70415 },
  { id: 7, name: 'Toyota Camry', plate: '433', status: 'rented', lat: 25.3016, lng: 51.4417, speed: 41, fuel: 66, odometer: 33870 },
  { id: 8, name: 'Mitsubishi Pajero', plate: '678', status: 'available', lat: 25.2776, lng: 51.5208, speed: 0, fuel: 79, odometer: 27455 },
];

export const contracts = [
  { id: 'C-1042', carId: 1, renter: 'A. Hassan', returnAt: 'Today 18:00', kmUsed: 412, kmIncluded: 500, state: 'ontime' },
  { id: 'C-1039', carId: 3, renter: 'R. Kumar', returnAt: 'Today 07:00', kmUsed: 288, kmIncluded: 300, state: 'overdue' },
  { id: 'C-1045', carId: 4, renter: 'M. Ali', returnAt: '15 Dec 10:00', kmUsed: 640, kmIncluded: 600, state: 'extrakm' },
  { id: 'C-1047', carId: 7, renter: 'S. Thomas', returnAt: '16 Dec 12:00', kmUsed: 95, kmIncluded: 400, state: 'ontime' },
];

export const alerts = [
  { id: 1, level: 'danger', text: 'Toyota Yaris 309 is 3 hours late' },
  { id: 2, level: 'warning', text: 'Land Cruiser 7742 speeding: 142 km/h' },
  { id: 3, level: 'danger', text: 'Nissan Sunny 551 near the Saudi border' },
  { id: 4, level: 'info', text: 'Kia Sportage 216 service is due' },
];

export const returnsToday = 6;

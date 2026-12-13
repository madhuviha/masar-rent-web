// Sample data for the first versions of the pages.
// Later this comes from the Masar Rent backend and Traccar.

const today = new Date();
const at = (dayOffset, hour, minute = 0) => {
  const d = new Date(today);
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
};

export const sampleState = {
  company: { name: 'Al Masar Rent a Car', city: 'Doha', currency: 'QAR' },
  rates: { extraKm: 0.5, lateHour: 25, fuelPer10: 15 },
  cars: [
    { id: 1, make: 'Toyota', model: 'Land Cruiser', plate: '7742', year: 2024, category: 'SUV', dailyRate: 450, kmPerDay: 250, status: 'rented', lat: 25.2854, lng: 51.531, speed: 64, fuel: 72, odometer: 48210, nextServiceKm: 50000, insuranceUntil: at(140, 0), istimaraUntil: at(160, 0) },
    { id: 2, make: 'Nissan', model: 'Patrol', plate: '120', year: 2023, category: 'SUV', dailyRate: 420, kmPerDay: 250, status: 'available', lat: 25.3205, lng: 51.5121, speed: 0, fuel: 95, odometer: 22140, nextServiceKm: 25000, insuranceUntil: at(20, 0), istimaraUntil: at(210, 0) },
    { id: 3, make: 'Toyota', model: 'Yaris', plate: '309', year: 2022, category: 'Economy', dailyRate: 120, kmPerDay: 200, status: 'rented', lat: 25.2609, lng: 51.5651, speed: 0, fuel: 31, odometer: 61802, nextServiceKm: 62000, insuranceUntil: at(95, 0), istimaraUntil: at(12, 0) },
    { id: 4, make: 'Nissan', model: 'Sunny', plate: '551', year: 2023, category: 'Economy', dailyRate: 110, kmPerDay: 200, status: 'rented', lat: 24.9909, lng: 51.5493, speed: 98, fuel: 48, odometer: 39950, nextServiceKm: 45000, insuranceUntil: at(200, 0), istimaraUntil: at(250, 0) },
    { id: 5, make: 'Hyundai', model: 'Elantra', plate: '884', year: 2024, category: 'Sedan', dailyRate: 160, kmPerDay: 200, status: 'available', lat: 25.3548, lng: 51.4398, speed: 0, fuel: 88, odometer: 15320, nextServiceKm: 20000, insuranceUntil: at(300, 0), istimaraUntil: at(320, 0) },
    { id: 6, make: 'Kia', model: 'Sportage', plate: '216', year: 2021, category: 'SUV', dailyRate: 220, kmPerDay: 250, status: 'maintenance', lat: 25.2048, lng: 51.4836, speed: 0, fuel: 54, odometer: 70415, nextServiceKm: 70000, insuranceUntil: at(60, 0), istimaraUntil: at(75, 0) },
    { id: 7, make: 'Toyota', model: 'Camry', plate: '433', year: 2024, category: 'Sedan', dailyRate: 190, kmPerDay: 200, status: 'rented', lat: 25.3016, lng: 51.4417, speed: 41, fuel: 66, odometer: 33870, nextServiceKm: 40000, insuranceUntil: at(180, 0), istimaraUntil: at(190, 0) },
    { id: 8, make: 'Mitsubishi', model: 'Pajero', plate: '678', year: 2022, category: 'SUV', dailyRate: 260, kmPerDay: 250, status: 'available', lat: 25.2776, lng: 51.5208, speed: 0, fuel: 79, odometer: 27455, nextServiceKm: 30000, insuranceUntil: at(8, 0), istimaraUntil: at(90, 0) },
  ],
  renters: [
    { id: 1, name: 'Ahmed Hassan', phone: '+974 5511 2233', idNumber: '28763400112', licenseUntil: at(400, 0), nationality: 'Qatar', blocked: false },
    { id: 2, name: 'Ravi Kumar', phone: '+974 6612 4455', idNumber: '29935600871', licenseUntil: at(220, 0), nationality: 'India', blocked: false },
    { id: 3, name: 'Mohammed Ali', phone: '+974 3345 6677', idNumber: '28881200455', licenseUntil: at(30, 0), nationality: 'Egypt', blocked: false },
    { id: 4, name: 'Sam Thomas', phone: '+974 7789 1122', idNumber: '29012300998', licenseUntil: at(500, 0), nationality: 'Philippines', blocked: false },
    { id: 5, name: 'Omar Khalid', phone: '+974 5590 3344', idNumber: '28456700321', licenseUntil: at(-5, 0), nationality: 'Jordan', blocked: true },
  ],
  contracts: [
    { id: 'C-1042', carId: 1, renterId: 1, start: at(-2, 9), end: at(0, 18), dailyRate: 450, kmPerDay: 250, deposit: 1000, odoOut: 47798, fuelOut: 100, status: 'open' },
    { id: 'C-1039', carId: 3, renterId: 2, start: at(-3, 7), end: at(0, 7), dailyRate: 120, kmPerDay: 200, deposit: 500, odoOut: 61514, fuelOut: 100, status: 'open' },
    { id: 'C-1045', carId: 4, renterId: 3, start: at(-1, 10), end: at(2, 10), dailyRate: 110, kmPerDay: 200, deposit: 500, odoOut: 39310, fuelOut: 100, status: 'open' },
    { id: 'C-1047', carId: 7, renterId: 4, start: at(0, 8), end: at(3, 12), dailyRate: 190, kmPerDay: 200, deposit: 700, odoOut: 33775, fuelOut: 100, status: 'open' },
    { id: 'C-1031', carId: 2, renterId: 1, start: at(-12, 9), end: at(-8, 9), dailyRate: 420, kmPerDay: 250, deposit: 1000, odoOut: 21200, fuelOut: 100, status: 'closed', odoIn: 22140, fuelIn: 90, returnedAt: at(-8, 11), invoiceId: 'INV-2031' },
  ],
  invoices: [
    { id: 'INV-2031', contractId: 'C-1031', date: at(-8, 11), lines: [['Rent 4 days × 420', 1680], ['Late return 2 h × 25', 50], ['Fuel 10% × 15', 15]], paid: true },
  ],
  maintenance: [
    { id: 1, carId: 6, type: 'Brake pads + oil change', due: at(0, 0), status: 'in progress', cost: 850 },
    { id: 2, carId: 3, type: 'Service at 62,000 km', due: at(3, 0), status: 'planned', cost: 450 },
    { id: 3, carId: 2, type: 'Insurance renewal', due: at(20, 0), status: 'planned', cost: 2400 },
    { id: 4, carId: 8, type: 'Insurance renewal', due: at(8, 0), status: 'planned', cost: 1900 },
  ],
  alerts: [
    { id: 1, level: 'danger', carId: 3, text: 'Toyota Yaris 309 is late (contract C-1039)', time: at(0, 10), read: false },
    { id: 2, level: 'warning', carId: 1, text: 'Land Cruiser 7742 speeding: 142 km/h on Salwa Road', time: at(0, 9, 40), read: false },
    { id: 3, level: 'danger', carId: 4, text: 'Nissan Sunny 551 is 8 km from the Saudi border (Abu Samra)', time: at(0, 9, 5), read: false },
    { id: 4, level: 'info', carId: 6, text: 'Kia Sportage 216 service is due', time: at(0, 8), read: true },
  ],
  companies: [
    { id: 1, name: 'Al Masar Rent a Car', city: 'Doha', plan: 'Pro', carLimit: 50, carsUsed: 8, active: true, joined: at(-120, 0) },
    { id: 2, name: 'Pearl Car Rental', city: 'Lusail', plan: 'Basic', carLimit: 20, carsUsed: 14, active: true, joined: at(-60, 0) },
    { id: 3, name: 'Desert Drive', city: 'Al Wakrah', plan: 'Basic', carLimit: 20, carsUsed: 6, active: false, joined: at(-30, 0) },
  ],
  users: [
    { id: 1, name: 'Madhu', email: 'admin@almasar.qa', role: 'superadmin', companyId: null, active: true },
    { id: 2, name: 'Khalid Al-Kuwari', email: 'owner@almasarrent.qa', role: 'owner', companyId: 1, active: true },
    { id: 3, name: 'Priya Nair', email: 'manager@almasarrent.qa', role: 'manager', companyId: 1, active: true },
    { id: 4, name: 'Joseph Mathew', email: 'counter@almasarrent.qa', role: 'staff', companyId: 1, active: true },
    { id: 5, name: 'Sara Ahmed', email: 'accounts@almasarrent.qa', role: 'accountant', companyId: 1, active: true },
    { id: 6, name: 'Faisal Saleh', email: 'owner@pearlrental.qa', role: 'owner', companyId: 2, active: true },
    { id: 7, name: 'Nabil Haddad', email: 'owner@desertdrive.qa', role: 'owner', companyId: 3, active: true },
  ],
  session: null,
  nextNumbers: { contract: 1048, invoice: 2032 },
};

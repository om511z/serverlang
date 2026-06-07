import Service from '../models/Service.js';
import Stylist from '../models/Stylist.js';

const defaultServices = [
  { name: 'Haircut', category: 'Hair', duration: 30, price: 299, description: 'Professional haircut with styling', icon: '✂️' },
  { name: 'Beard Trim', category: 'Grooming', duration: 15, price: 149, description: 'Precise beard shaping & trim', icon: '🧔' },
  { name: 'Shaving', category: 'Grooming', duration: 20, price: 199, description: 'Clean shave with hot towel', icon: '🪒' },
  { name: 'Hair Wash', category: 'Hair', duration: 15, price: 99, description: 'Shampoo & conditioner wash', icon: '🚿' },
  { name: 'Hair Styling', category: 'Hair', duration: 45, price: 499, description: 'Blow-dry & professional styling', icon: '💇' },
  { name: 'Hair Coloring', category: 'Hair', duration: 120, price: 2499, description: 'Full color, highlights, or balayage', icon: '🎨' },
  { name: 'Hair Spa', category: 'Hair', duration: 60, price: 999, description: 'Deep conditioning & scalp treatment', icon: '🧖' },
  { name: 'Head Massage', category: 'Spa', duration: 30, price: 399, description: 'Relaxing head & scalp massage', icon: '💆' },
  { name: 'Facial', category: 'Skin', duration: 60, price: 1499, description: 'Deep cleanse, exfoliate & hydrate', icon: '🧴' },
  { name: 'Cleanup', category: 'Skin', duration: 30, price: 599, description: 'Quick skin cleanup & glow', icon: '🧹' },
  { name: 'Detan Treatment', category: 'Skin', duration: 45, price: 799, description: 'Remove tan & brighten skin', icon: '🌿' },
  { name: 'Keratin Treatment', category: 'Hair', duration: 150, price: 5999, description: 'Smoothing & frizz-free treatment', icon: '✨' },
  { name: 'Straightening', category: 'Hair', duration: 120, price: 4999, description: 'Permanent hair straightening', icon: '🔥' },
  { name: 'Manicure', category: 'Nails', duration: 45, price: 499, description: 'Nail care, shaping & polish', icon: '💅' },
  { name: 'Pedicure', category: 'Nails', duration: 45, price: 599, description: 'Foot care, scrub & polish', icon: '🦶' },
];

const defaultStylists = [
  { name: 'Emma Richardson', specialty: 'Hair Styling & Coloring', image: 'https://images.pexels.com/photos/29062228/pexels-photo-29062228.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940', rating: 4.9, experience: '8 years' },
  { name: 'Sophia Martinez', specialty: 'Bridal & Makeup', image: 'https://images.pexels.com/photos/30886745/pexels-photo-30886745.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940', rating: 4.8, experience: '6 years' },
  { name: 'Olivia Chen', specialty: 'Skincare & Facials', image: 'https://images.pexels.com/photos/19679199/pexels-photo-19679199.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940', rating: 4.7, experience: '5 years' },
  { name: 'Isabella Jones', specialty: 'Nails & Spa', image: 'https://images.pexels.com/photos/29877719/pexels-photo-29877719.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940', rating: 4.9, experience: '7 years' },
];

export const seedDatabase = async () => {
  try {
    const svcCount = await Service.countDocuments();
    if (svcCount === 0) {
      await Service.insertMany(defaultServices);
      console.log('🌱 Seeded 15 default services');
    }
    const styCount = await Stylist.countDocuments();
    if (styCount === 0) {
      await Stylist.insertMany(defaultStylists);
      console.log('🌱 Seeded 4 default stylists');
    }
  } catch (err) {
    console.error('Seed error:', err);
  }
};

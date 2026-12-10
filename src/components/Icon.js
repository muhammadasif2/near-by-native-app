import {
  Banknote, Bed, Bus, Cake, CircleDot, Coffee, Droplets, Fuel, Hospital, Landmark, MapPin, MoonStar,
  Pill, Plane, PlugZap, ShoppingBag, ShoppingBasket, ShoppingCart, SquareParking, TrainFront,
  Utensils, Wrench,
} from 'lucide-react';

const icons = {
  banknote: Banknote, bed: Bed, bus: Bus, cake: Cake, 'circle-dot': CircleDot, coffee: Coffee, droplets: Droplets,
  fuel: Fuel, hospital: Hospital, landmark: Landmark, 'map-pin': MapPin, 'moon-star': MoonStar,
  pill: Pill, plane: Plane, 'plug-zap': PlugZap, 'shopping-bag': ShoppingBag,
  'shopping-basket': ShoppingBasket, 'shopping-cart': ShoppingCart, 'square-parking': SquareParking,
  'train-front': TrainFront, utensils: Utensils, wrench: Wrench,
};

export default function CategoryIcon({ name, ...props }) {
  const Component = icons[name] ?? MapPin;
  return <Component aria-hidden="true" {...props} />;
}

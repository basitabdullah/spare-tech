import { Smartphone, Battery, Headphones, Shield, Cable, Wrench } from 'lucide-react';

const categories = [
  {
    icon: Smartphone,
    title: 'Screens & Displays',
    description: 'Premium quality LCD and OLED screens',
  },
  {
    icon: Battery,
    title: 'Batteries',
    description: 'High-capacity replacement batteries',
  },
  {
    icon: Headphones,
    title: 'Audio Accessories',
    description: 'Earphones, headsets, and speakers',
  },
  {
    icon: Shield,
    title: 'Protection',
    description: 'Cases, covers, and screen protectors',
  },
  {
    icon: Cable,
    title: 'Cables & Chargers',
    description: 'Fast charging cables and adapters',
  },
  {
    icon: Wrench,
    title: 'Repair Tools',
    description: 'Professional repair kits and tools',
  },
];

export default function Categories() {
  return (
    <section id="products" className="py-32 bg-white">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="text-center mb-20">
          <h2 className="text-5xl md:text-6xl font-bold tracking-tight text-gray-900 mb-6">
            Everything you need.
          </h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Browse our extensive collection of mobile parts and accessories
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {categories.map((category, index) => {
            const Icon = category.icon;
            return (
              <div
                key={index}
                className="group relative p-8 bg-gray-50 rounded-3xl hover:bg-white hover:shadow-2xl transition-all duration-500 cursor-pointer hover:-translate-y-2"
              >
                <div className="mb-6 inline-block p-4 bg-white rounded-2xl group-hover:bg-gray-900 transition-colors duration-500 shadow-lg">
                  <Icon className="w-8 h-8 text-gray-900 group-hover:text-white transition-colors duration-500" strokeWidth={1.5} />
                </div>
                <h3 className="text-2xl font-semibold text-gray-900 mb-3">
                  {category.title}
                </h3>
                <p className="text-gray-600 leading-relaxed">
                  {category.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

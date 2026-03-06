import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import Navbar from '../components/Navbar';
import { Music, Briefcase, Laugh, PartyPopper, Laptop, Calendar, MapPin, ArrowRight } from 'lucide-react';
import { API_URL } from '../lib/supabase';
import { publicAnonKey } from '/utils/supabase/info';
import { motion } from 'framer-motion';

const categoryIcons: Record<string, any> = {
  music: Music,
  workshops: Briefcase,
  comedy: Laugh,
  festivals: PartyPopper,
  tech: Laptop,
};

const categoryImages: Record<string, string> = {
  music: 'https://images.unsplash.com/photo-1767969457898-51d5e9cf81d2?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxsaXZlJTIwbXVzaWMlMjBwZXJmb3JtYW5jZSUyMHN0YWdlfGVufDF8fHx8MTc3MjYxOTA4M3ww&ixlib=rb-4.1.0&q=80&w=1080',
  workshops: 'https://images.unsplash.com/photo-1765438863717-49fca900f861?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxidXNpbmVzcyUyMHdvcmtzaG9wJTIwdHJhaW5pbmclMjBzZW1pbmFyfGVufDF8fHx8MTc3MjcyMTU1OXww&ixlib=rb-4.1.0&q=80&w=1080',
  comedy: 'https://images.unsplash.com/photo-1648237409808-aa4649c07ec8?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzdGFuZCUyMHVwJTIwY29tZWR5JTIwc2hvdyUyMG1pY3JvcGhvbmV8ZW58MXx8fHwxNzcyNzMwMDUwfDA&ixlib=rb-4.1.0&q=80&w=1080',
  festivals: 'https://images.unsplash.com/photo-1759911082543-7602ce5b4431?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxvdXRkb29yJTIwZmVzdGl2YWwlMjBjZWxlYnJhdGlvbiUyMGNvbG9yZnVsfGVufDF8fHx8MTc3MjczMDA1MHww&ixlib=rb-4.1.0&q=80&w=1080',
  tech: 'https://images.unsplash.com/photo-1762968269894-1d7e1ce8894e?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx0ZWNoJTIwY29uZmVyZW5jZSUyMHByZXNlbnRhdGlvbiUyMGF1ZGllbmNlfGVufDF8fHx8MTc3MjY3NzQzOHww&ixlib=rb-4.1.0&q=80&w=1080',
};

export default function LandingPage() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [categoriesRes, eventsRes] = await Promise.all([
        fetch(`${API_URL}/categories`, {
          headers: { 'Authorization': `Bearer ${publicAnonKey}` },
        }),
        fetch(`${API_URL}/events`, {
          headers: { 'Authorization': `Bearer ${publicAnonKey}` },
        }),
      ]);

      const categoriesData = await categoriesRes.json();
      const eventsData = await eventsRes.json();

      setCategories(categoriesData.categories || []);
      setEvents(eventsData.events || []);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* Hero Section */}
      <section className="relative h-[500px] bg-gradient-to-r from-purple-600 to-pink-600 overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1619973226698-b77a5b5dd14b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtdXNpYyUyMGNvbmNlcnQlMjBjcm93ZCUyMGZlc3RpdmFsJTIwbGlnaHRzfGVufDF8fHx8MTc3MjczMDA0OHww&ixlib=rb-4.1.0&q=80&w=1080"
            alt="Hero"
            className="w-full h-full object-cover opacity-20"
          />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-white max-w-2xl"
          >
            <h1 className="text-5xl md:text-6xl font-bold mb-4">
              Discover Amazing Events Near You
            </h1>
            <p className="text-xl mb-8 text-white/90">
              From music concerts to tech conferences, find and book tickets to the best events happening around you.
            </p>
            <Button size="lg" variant="secondary" className="gap-2">
              Explore Events
              <ArrowRight className="h-5 w-5" />
            </Button>
          </motion.div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-2">Browse by Category</h2>
            <p className="text-muted-foreground">Find events that match your interests</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
            {categories.map((category, index) => {
              const Icon = categoryIcons[category.id];
              return (
                <motion.div
                  key={category.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: index * 0.1 }}
                >
                  <Card
                    className="cursor-pointer hover:shadow-lg transition-all duration-300 overflow-hidden group"
                    onClick={() => navigate(`/category/${category.id}`)}
                  >
                    <div className="relative h-32 overflow-hidden">
                      <img
                        src={categoryImages[category.id]}
                        alt={category.name}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                    </div>
                    <CardContent className="p-4">
                      <div className="flex items-center gap-2">
                        {Icon && <Icon className="h-5 w-5 text-primary" />}
                        <h3 className="font-semibold">{category.name}</h3>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Trending Events Section */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-2">Trending Events</h2>
            <p className="text-muted-foreground">Don't miss out on these popular events</p>
          </div>

          {loading ? (
            <div className="text-center py-12">
              <div className="text-lg text-muted-foreground">Loading events...</div>
            </div>
          ) : events.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground mb-4">No events available yet.</p>
              <p className="text-sm text-muted-foreground">
                Check back soon or create your first event!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {events.slice(0, 6).map((event, index) => (
                <motion.div
                  key={event.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: index * 0.1 }}
                >
                  <Card
                    className="overflow-hidden cursor-pointer hover:shadow-xl transition-all duration-300 group"
                    onClick={() => navigate(`/event/${event.id}`)}
                  >
                    <div className="relative h-48 overflow-hidden">
                      <img
                        src={event.posterUrl || categoryImages[event.category] || categoryImages.music}
                        alt={event.name}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                      />
                      <Badge className="absolute top-3 right-3 bg-white text-black hover:bg-white">
                        {categories.find(c => c.id === event.category)?.name || event.category}
                      </Badge>
                    </div>
                    <CardContent className="p-4">
                      <h3 className="font-semibold text-lg mb-2 line-clamp-1">{event.name}</h3>
                      <div className="space-y-2 text-sm text-muted-foreground">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4" />
                          <span>{formatDate(event.date)}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4" />
                          <span className="line-clamp-1">{event.venue}</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between mt-4">
                        <span className="font-bold text-lg">₹{event.price}</span>
                        <Button size="sm" className="gap-2">
                          Book Now
                          <ArrowRight className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="flex items-center justify-center gap-2 mb-4">
              <Calendar className="h-6 w-6" />
              <span className="text-xl font-bold">EventHub</span>
            </div>
            <p className="text-gray-400">
              Your destination for discovering and booking amazing events
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
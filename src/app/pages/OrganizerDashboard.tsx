import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Badge } from '../components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table';
import {
  LayoutDashboard,
  Plus,
  CalendarDays,
  Ticket,
  User,
  LogOut,
  Calendar,
  MapPin,
  DollarSign,
  Users,
  TrendingUp,
  Edit3,
  Trash2,
  Upload,
  X,
  ChevronRight,
  BarChart3,
  Menu,
  Bell,
  Search,
  Eye,
  CheckCircle,
  Clock,
  ImageIcon,
  ArrowUpRight,
  Star,
} from 'lucide-react';
import { API_URL } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';

type Section = 'dashboard' | 'create-event' | 'my-events' | 'bookings' | 'profile';

const categoryImages: Record<string, string> = {
  music: 'https://images.unsplash.com/photo-1767969457898-51d5e9cf81d2?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=800',
  workshops: 'https://images.unsplash.com/photo-1765438863717-49fca900f861?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=800',
  comedy: 'https://images.unsplash.com/photo-1648237409808-aa4649c07ec8?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=800',
  festivals: 'https://images.unsplash.com/photo-1759911082543-7602ce5b4431?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=800',
  tech: 'https://images.unsplash.com/photo-1762968269894-1d7e1ce8894e?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=800',
};

const CATEGORIES = [
  { id: 'music', name: 'Music' },
  { id: 'workshops', name: 'Workshops' },
  { id: 'comedy', name: 'Stand-up Comedy' },
  { id: 'festivals', name: 'Festivals' },
  { id: 'tech', name: 'Tech Events' },
];

function formatDate(dateString: string) {
  if (!dateString) return '—';
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatDateTime(dateString: string) {
  if (!dateString) return '—';
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// ─── Sidebar Nav Item ──────────────────────────────────────────────────────────
function NavItem({
  icon: Icon,
  label,
  active,
  onClick,
  collapsed,
}: {
  icon: any;
  label: string;
  active: boolean;
  onClick: () => void;
  collapsed: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl w-full text-left transition-all duration-200 group relative ${
        active
          ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/25'
          : 'text-slate-400 hover:bg-slate-800 hover:text-white'
      }`}
    >
      <Icon className={`h-5 w-5 flex-shrink-0 ${active ? 'text-white' : 'text-slate-400 group-hover:text-white'}`} />
      {!collapsed && (
        <span className="text-sm font-medium truncate">{label}</span>
      )}
      {!collapsed && active && (
        <ChevronRight className="h-4 w-4 ml-auto opacity-60" />
      )}
      {collapsed && (
        <span className="absolute left-full ml-2 px-2 py-1 bg-slate-700 text-white text-xs rounded-md opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-50 shadow-lg">
          {label}
        </span>
      )}
    </button>
  );
}

// ─── Stat Card ─────────────────────────────────────────────────────────────────
function StatCard({
  title,
  value,
  icon: Icon,
  trend,
  color,
  subtitle,
}: {
  title: string;
  value: string | number;
  icon: any;
  trend?: string;
  color: string;
  subtitle?: string;
}) {
  return (
    <Card className="border-0 shadow-md hover:shadow-lg transition-shadow overflow-hidden">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-sm font-medium text-muted-foreground mb-1">{title}</p>
            <p className="text-3xl font-bold tracking-tight">{value}</p>
            {subtitle && <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>}
            {trend && (
              <div className="flex items-center gap-1 mt-2">
                <ArrowUpRight className="h-3 w-3 text-emerald-500" />
                <span className="text-xs font-medium text-emerald-600">{trend}</span>
              </div>
            )}
          </div>
          <div className={`p-3 rounded-xl ${color}`}>
            <Icon className="h-6 w-6 text-white" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Dashboard Overview Section ────────────────────────────────────────────────
function DashboardSection({
  events,
  bookings,
  onNavigate,
}: {
  events: any[];
  bookings: any[];
  onNavigate: (section: Section) => void;
}) {
  const totalEvents = events.length;
  const totalBookings = events.reduce((s, e) => s + (e.bookingsCount || 0), 0);
  const totalRevenue = events.reduce((s, e) => s + (e.price * (e.bookingsCount || 0)), 0);
  const upcomingEvents = events.filter((e) => new Date(e.date) >= new Date()).length;

  const recentEvents = [...events]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 4);

  const recentBookings = [...bookings]
    .sort((a, b) => new Date(b.bookedAt).getTime() - new Date(a.bookedAt).getTime())
    .slice(0, 5);

  return (
    <motion.div
      key="dashboard"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      transition={{ duration: 0.25 }}
      className="space-y-8"
    >
      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <StatCard
          title="Total Events"
          value={totalEvents}
          icon={CalendarDays}
          color="bg-purple-500"
          subtitle="Events created"
          trend={totalEvents > 0 ? 'Active' : undefined}
        />
        <StatCard
          title="Total Bookings"
          value={totalBookings}
          icon={Ticket}
          color="bg-blue-500"
          subtitle="Tickets sold"
        />
        <StatCard
          title="Total Revenue"
          value={`₹${totalRevenue.toLocaleString()}`}
          icon={DollarSign}
          color="bg-emerald-500"
          subtitle="Gross earnings"
        />
        <StatCard
          title="Upcoming Events"
          value={upcomingEvents}
          icon={TrendingUp}
          color="bg-orange-500"
          subtitle="Scheduled"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Recent Events */}
        <div className="xl:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Recent Events</h2>
            <Button
              variant="ghost"
              size="sm"
              className="text-purple-600 hover:text-purple-700 gap-1 text-sm"
              onClick={() => onNavigate('my-events')}
            >
              View all <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
          {recentEvents.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="py-12 text-center">
                <CalendarDays className="h-10 w-10 mx-auto mb-3 text-muted-foreground" />
                <p className="text-muted-foreground text-sm">No events yet. Create your first event!</p>
                <Button className="mt-4 gap-2" size="sm" onClick={() => onNavigate('create-event')}>
                  <Plus className="h-4 w-4" /> Create Event
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {recentEvents.map((event, i) => (
                <motion.div
                  key={event.id}
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.07 }}
                >
                  <Card className="hover:shadow-md transition-shadow">
                    <CardContent className="p-4">
                      <div className="flex gap-4 items-center">
                        <div className="w-16 h-16 rounded-xl overflow-hidden flex-shrink-0">
                          <img
                            src={event.posterUrl || categoryImages[event.category] || categoryImages.music}
                            alt={event.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-semibold text-sm line-clamp-1">{event.name}</h3>
                            <Badge variant="outline" className="text-xs flex-shrink-0 capitalize">
                              {event.category}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {formatDate(event.date)}
                            </span>
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              <span className="truncate max-w-[120px]">{event.venue}</span>
                            </span>
                          </div>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <div className="font-bold text-sm">₹{event.price}</div>
                          <div className="text-xs text-muted-foreground mt-0.5">
                            {event.bookingsCount || 0} booked
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Bookings */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Recent Bookings</h2>
            <Button
              variant="ghost"
              size="sm"
              className="text-purple-600 hover:text-purple-700 gap-1 text-sm"
              onClick={() => onNavigate('bookings')}
            >
              View all <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
          {recentBookings.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="py-10 text-center">
                <Users className="h-10 w-10 mx-auto mb-3 text-muted-foreground" />
                <p className="text-muted-foreground text-sm">No bookings yet</p>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="p-0">
                <div className="divide-y">
                  {recentBookings.map((booking, i) => (
                    <div key={booking.id} className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-400 to-blue-500 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                          {(booking.userName || 'U').charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{booking.userName || 'Unknown'}</p>
                          <p className="text-xs text-muted-foreground truncate">{booking.eventName}</p>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <p className="text-sm font-semibold">₹{booking.totalPrice}</p>
                          <p className="text-xs text-muted-foreground">{booking.ticketCount}t</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </motion.div>
  );
}

// ─── Create Event Section ──────────────────────────────────────────────────────
function CreateEventSection({
  onSuccess,
  getAccessToken,
}: {
  onSuccess: () => void;
  getAccessToken: () => Promise<string | null>;
}) {
  const [loading, setLoading] = useState(false);
  const [posterFile, setPosterFile] = useState<File | null>(null);
  const [posterPreview, setPosterPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: '',
    date: '',
    venue: '',
    price: '',
    totalTickets: '',
  });

  const handleInput = (field: string, value: string) =>
    setFormData((prev) => ({ ...prev, [field]: value }));

  const handlePosterChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5242880) { toast.error('File size should be less than 5MB'); return; }
    setPosterFile(file);
    setPosterPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.category || !formData.date || !formData.venue || !formData.price) {
      toast.error('Please fill in all required fields');
      return;
    }
    setLoading(true);
    try {
      const accessToken = await getAccessToken();
      let posterPath = '';

      if (posterFile) {
        const fd = new FormData();
        fd.append('file', posterFile);
        const uploadRes = await fetch(`${API_URL}/upload-poster`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${accessToken}` },
          body: fd,
        });
        if (!uploadRes.ok) throw new Error('Failed to upload poster');
        const uploadData = await uploadRes.json();
        posterPath = uploadData.path;
      }

      const res = await fetch(`${API_URL}/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify({
          name: formData.name,
          description: formData.description,
          category: formData.category,
          date: formData.date,
          venue: formData.venue,
          price: parseFloat(formData.price),
          totalTickets: formData.totalTickets ? parseInt(formData.totalTickets) : null,
          posterPath,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to create event');
      }

      toast.success('Event published successfully!');
      setFormData({ name: '', description: '', category: '', date: '', venue: '', price: '', totalTickets: '' });
      setPosterFile(null);
      setPosterPreview(null);
      onSuccess();
    } catch (error: any) {
      console.error('Create event error:', error);
      toast.error(error.message || 'Failed to create event');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      key="create-event"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      transition={{ duration: 0.25 }}
    >
      <div className="max-w-2xl">
        <div className="mb-6">
          <h2 className="text-xl font-semibold">Create New Event</h2>
          <p className="text-sm text-muted-foreground mt-1">Fill in the details to publish your event</p>
        </div>

        <Card className="shadow-sm">
          <CardContent className="p-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Poster Upload */}
              <div className="space-y-2">
                <Label>Event Poster</Label>
                <div
                  className={`border-2 border-dashed rounded-xl transition-colors cursor-pointer ${
                    posterPreview ? 'border-purple-300' : 'border-slate-200 hover:border-purple-300'
                  }`}
                  onClick={() => !posterPreview && fileInputRef.current?.click()}
                >
                  {posterPreview ? (
                    <div className="relative">
                      <img
                        src={posterPreview}
                        alt="Poster preview"
                        className="w-full h-56 object-cover rounded-xl"
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        className="absolute top-3 right-3 h-8 w-8"
                        onClick={(e) => { e.stopPropagation(); setPosterFile(null); setPosterPreview(null); }}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                      <div className="absolute bottom-3 left-3">
                        <Badge className="bg-black/60 text-white border-0 gap-1.5">
                          <ImageIcon className="h-3 w-3" /> Poster uploaded
                        </Badge>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-10 px-4">
                      <div className="w-12 h-12 rounded-xl bg-purple-50 flex items-center justify-center mb-3">
                        <Upload className="h-6 w-6 text-purple-500" />
                      </div>
                      <p className="text-sm font-medium text-slate-700">Click to upload event poster</p>
                      <p className="text-xs text-muted-foreground mt-1">PNG, JPG up to 5MB</p>
                    </div>
                  )}
                  <input ref={fileInputRef} type="file" accept="image/*" onChange={handlePosterChange} className="hidden" />
                </div>
              </div>

              {/* Name */}
              <div className="space-y-2">
                <Label htmlFor="name">Event Name <span className="text-red-500">*</span></Label>
                <Input id="name" placeholder="e.g., Summer Music Festival 2026" value={formData.name} onChange={(e) => handleInput('name', e.target.value)} required />
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea id="description" placeholder="Tell attendees what makes your event special..." rows={3} value={formData.description} onChange={(e) => handleInput('description', e.target.value)} />
              </div>

              {/* Category */}
              <div className="space-y-2">
                <Label>Category <span className="text-red-500">*</span></Label>
                <Select value={formData.category} onValueChange={(v) => handleInput('category', v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Date, Price, Tickets */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="date">Event Date <span className="text-red-500">*</span></Label>
                  <Input id="date" type="date" value={formData.date} onChange={(e) => handleInput('date', e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="price">Ticket Price (₹) <span className="text-red-500">*</span></Label>
                  <Input id="price" type="number" min="0" step="0.01" placeholder="0.00" value={formData.price} onChange={(e) => handleInput('price', e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="totalTickets">Total Tickets</Label>
                  <Input id="totalTickets" type="number" min="1" placeholder="Unlimited" value={formData.totalTickets} onChange={(e) => handleInput('totalTickets', e.target.value)} />
                </div>
              </div>

              {/* Venue */}
              <div className="space-y-2">
                <Label htmlFor="venue">Venue <span className="text-red-500">*</span></Label>
                <Input id="venue" placeholder="e.g., Jawaharlal Nehru Stadium, New Delhi" value={formData.venue} onChange={(e) => handleInput('venue', e.target.value)} required />
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-2">
                <Button type="button" variant="outline" className="flex-1" onClick={() => { setFormData({ name: '', description: '', category: '', date: '', venue: '', price: '', totalTickets: '' }); setPosterFile(null); setPosterPreview(null); }}>
                  Clear Form
                </Button>
                <Button type="submit" className="flex-1 bg-purple-600 hover:bg-purple-700 gap-2" disabled={loading}>
                  {loading ? (
                    <><span className="animate-spin">⟳</span> Publishing...</>
                  ) : (
                    <><Plus className="h-4 w-4" /> Publish Event</>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
}

// ─── My Events Section ─────────────────────────────────────────────────────────
function MyEventsSection({
  events,
  onDelete,
  onEdit,
}: {
  events: any[];
  onDelete: (id: string) => void;
  onEdit: (event: any) => void;
}) {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');

  const filtered = events.filter((e) => {
    const matchSearch = e.name?.toLowerCase().includes(search.toLowerCase()) || e.venue?.toLowerCase().includes(search.toLowerCase());
    const matchCat = filterCategory === 'all' || e.category === filterCategory;
    return matchSearch && matchCat;
  });

  return (
    <motion.div
      key="my-events"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">My Events</h2>
          <p className="text-sm text-muted-foreground mt-0.5">{events.length} event{events.length !== 1 ? 's' : ''} created</p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-initial">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search events..." className="pl-9 w-full sm:w-52" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <Select value={filterCategory} onValueChange={setFilterCategory}>
            <SelectTrigger className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {CATEGORIES.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-16 text-center">
            <CalendarDays className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">{events.length === 0 ? 'No events yet' : 'No results found'}</h3>
            <p className="text-muted-foreground text-sm">{events.length === 0 ? 'Create your first event to get started' : 'Try adjusting your search or filter'}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((event, i) => {
            const isUpcoming = new Date(event.date) >= new Date();
            return (
              <motion.div
                key={event.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
              >
                <Card className="overflow-hidden hover:shadow-lg transition-shadow group">
                  <div className="relative h-44 overflow-hidden">
                    <img
                      src={event.posterUrl || categoryImages[event.category] || categoryImages.music}
                      alt={event.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                    <div className="absolute top-3 left-3 flex gap-2">
                      <Badge className={`text-xs ${isUpcoming ? 'bg-emerald-500' : 'bg-slate-500'} border-0 text-white`}>
                        {isUpcoming ? (
                          <><Clock className="h-3 w-3 mr-1" />Upcoming</>
                        ) : (
                          <><CheckCircle className="h-3 w-3 mr-1" />Past</>
                        )}
                      </Badge>
                    </div>
                    <Badge className="absolute top-3 right-3 bg-white/90 text-black hover:bg-white border-0 text-xs capitalize">
                      {event.category}
                    </Badge>
                    <div className="absolute bottom-3 left-3">
                      <span className="text-white font-bold text-lg">₹{event.price}</span>
                    </div>
                  </div>

                  <CardContent className="p-4">
                    <h3 className="font-semibold text-base mb-2 line-clamp-1">{event.name}</h3>
                    <div className="space-y-1.5 text-xs text-muted-foreground mb-3">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5" />
                        <span>{formatDate(event.date)}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5" />
                        <span className="line-clamp-1">{event.venue}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Ticket className="h-3.5 w-3.5" />
                        <span>{event.bookingsCount || 0} tickets booked</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-3 border-t">
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1 gap-1.5 text-xs h-8"
                        onClick={() => navigate(`/event/${event.id}`)}
                      >
                        <Eye className="h-3.5 w-3.5" /> View
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1 gap-1.5 text-xs h-8 border-blue-200 text-blue-600 hover:bg-blue-50"
                        onClick={() => onEdit(event)}
                      >
                        <Edit3 className="h-3.5 w-3.5" /> Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 w-8 p-0 border-red-200 text-red-500 hover:bg-red-50"
                        onClick={() => onDelete(event.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}

// ─── Bookings Section ──────────────────────────────────────────────────────────
function BookingsSection({ bookings }: { bookings: any[] }) {
  const [search, setSearch] = useState('');
  const filtered = bookings.filter(
    (b) =>
      b.userName?.toLowerCase().includes(search.toLowerCase()) ||
      b.eventName?.toLowerCase().includes(search.toLowerCase()) ||
      b.userEmail?.toLowerCase().includes(search.toLowerCase())
  );
  const totalRevenue = bookings.reduce((s, b) => s + (b.totalPrice || 0), 0);
  const totalTickets = bookings.reduce((s, b) => s + (b.ticketCount || 0), 0);

  return (
    <motion.div
      key="bookings"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Bookings</h2>
          <p className="text-sm text-muted-foreground mt-0.5">{bookings.length} total booking{bookings.length !== 1 ? 's' : ''}</p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name or event..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Mini stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <Card className="border-0 bg-purple-50">
          <CardContent className="p-4">
            <p className="text-xs text-purple-600 font-medium">Total Bookings</p>
            <p className="text-2xl font-bold text-purple-700 mt-1">{bookings.length}</p>
          </CardContent>
        </Card>
        <Card className="border-0 bg-emerald-50">
          <CardContent className="p-4">
            <p className="text-xs text-emerald-600 font-medium">Total Revenue</p>
            <p className="text-2xl font-bold text-emerald-700 mt-1">₹{totalRevenue.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card className="border-0 bg-blue-50 col-span-2 sm:col-span-1">
          <CardContent className="p-4">
            <p className="text-xs text-blue-600 font-medium">Tickets Sold</p>
            <p className="text-2xl font-bold text-blue-700 mt-1">{totalTickets}</p>
          </CardContent>
        </Card>
      </div>

      {filtered.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-16 text-center">
            <Users className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">{bookings.length === 0 ? 'No bookings yet' : 'No results found'}</h3>
            <p className="text-muted-foreground text-sm">
              {bookings.length === 0 ? 'Bookings will appear here once users purchase tickets' : 'Try adjusting your search'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card className="shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50 hover:bg-slate-50">
                  <TableHead className="font-semibold text-slate-700">Attendee</TableHead>
                  <TableHead className="font-semibold text-slate-700">Event</TableHead>
                  <TableHead className="font-semibold text-slate-700">Booking Date</TableHead>
                  <TableHead className="font-semibold text-slate-700 text-center">Tickets</TableHead>
                  <TableHead className="font-semibold text-slate-700 text-right">Amount</TableHead>
                  <TableHead className="font-semibold text-slate-700 text-center">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((booking, i) => (
                  <TableRow key={booking.id} className="hover:bg-slate-50/50">
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-400 to-blue-500 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                          {(booking.userName || 'U').charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium text-sm">{booking.userName || 'Unknown'}</p>
                          {booking.userEmail && (
                            <p className="text-xs text-muted-foreground">{booking.userEmail}</p>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <p className="font-medium text-sm line-clamp-1 max-w-[180px]">{booking.eventName}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(booking.eventDate)}</p>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                      {formatDateTime(booking.bookedAt)}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant="secondary" className="font-semibold">
                        {booking.ticketCount}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-semibold text-sm">
                      ₹{booking.totalPrice?.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge className={`text-xs capitalize ${booking.status === 'confirmed' ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-100' : 'bg-slate-100 text-slate-600'}`}>
                        {booking.status || 'confirmed'}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>
      )}
    </motion.div>
  );
}

// ─── Profile Section ───────────────────────────────────────────────────────────
function ProfileSection({ user, events, bookings }: { user: any; events: any[]; bookings: any[] }) {
  return (
    <motion.div
      key="profile"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      transition={{ duration: 0.25 }}
      className="space-y-6 max-w-2xl"
    >
      <div>
        <h2 className="text-xl font-semibold">Profile</h2>
        <p className="text-sm text-muted-foreground mt-0.5">Your organizer account details</p>
      </div>

      <Card className="shadow-sm overflow-hidden">
        <div className="h-24 bg-gradient-to-r from-purple-600 to-blue-600" />
        <CardContent className="px-6 pb-6">
          <div className="-mt-10 mb-4 flex items-end justify-between">
            <div className="w-20 h-20 rounded-2xl bg-white border-4 border-white shadow-md flex items-center justify-center">
              <span className="text-3xl font-bold text-purple-600">
                {(user?.user_metadata?.name || user?.email || 'O').charAt(0).toUpperCase()}
              </span>
            </div>
            <Badge className="bg-purple-100 text-purple-700 hover:bg-purple-100 border-0 mb-1">
              <Star className="h-3 w-3 mr-1" />
              Organizer
            </Badge>
          </div>

          <h2 className="text-xl font-bold">{user?.user_metadata?.name || 'Organizer'}</h2>
          <p className="text-muted-foreground text-sm mt-0.5">{user?.email}</p>

          <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t">
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">{events.length}</div>
              <div className="text-xs text-muted-foreground mt-0.5">Events Created</div>
            </div>
            <div className="text-center border-x">
              <div className="text-2xl font-bold text-blue-600">
                {events.reduce((s, e) => s + (e.bookingsCount || 0), 0)}
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">Tickets Sold</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-emerald-600">
                ₹{events.reduce((s, e) => s + (e.price * (e.bookingsCount || 0)), 0).toLocaleString()}
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">Revenue</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Account Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-50">
            <User className="h-4 w-4 text-slate-400" />
            <div>
              <p className="text-xs text-muted-foreground">Full Name</p>
              <p className="text-sm font-medium">{user?.user_metadata?.name || '—'}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-50">
            <User className="h-4 w-4 text-slate-400" />
            <div>
              <p className="text-xs text-muted-foreground">Email Address</p>
              <p className="text-sm font-medium">{user?.email || '—'}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-50">
            <BarChart3 className="h-4 w-4 text-slate-400" />
            <div>
              <p className="text-xs text-muted-foreground">Account Role</p>
              <p className="text-sm font-medium capitalize">{user?.user_metadata?.role || 'organizer'}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ─── Edit Event Dialog ─────────────────────────────────────────────────────────
function EditEventDialog({
  event,
  open,
  onClose,
  onSave,
  getAccessToken,
}: {
  event: any;
  open: boolean;
  onClose: () => void;
  onSave: (updated: any) => void;
  getAccessToken: () => Promise<string | null>;
}) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: event?.name || '',
    description: event?.description || '',
    category: event?.category || '',
    date: event?.date || '',
    venue: event?.venue || '',
    price: event?.price?.toString() || '',
  });

  useEffect(() => {
    if (event) {
      setFormData({
        name: event.name || '',
        description: event.description || '',
        category: event.category || '',
        date: event.date || '',
        venue: event.venue || '',
        price: event.price?.toString() || '',
      });
    }
  }, [event]);

  const handleInput = (field: string, value: string) =>
    setFormData((prev) => ({ ...prev, [field]: value }));

  const handleSave = async () => {
    if (!formData.name || !formData.category || !formData.date || !formData.venue || !formData.price) {
      toast.error('Please fill in all required fields');
      return;
    }
    setLoading(true);
    try {
      const accessToken = await getAccessToken();
      const res = await fetch(`${API_URL}/events/${event.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify({
          name: formData.name,
          description: formData.description,
          category: formData.category,
          date: formData.date,
          venue: formData.venue,
          price: parseFloat(formData.price),
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to update event');
      }
      const data = await res.json();
      toast.success('Event updated successfully!');
      onSave(data.event);
      onClose();
    } catch (error: any) {
      console.error('Update event error:', error);
      toast.error(error.message || 'Failed to update event');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit Event</DialogTitle>
          <DialogDescription>Update your event details below</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label>Event Name</Label>
            <Input value={formData.name} onChange={(e) => handleInput('name', e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea rows={3} value={formData.description} onChange={(e) => handleInput('description', e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Category</Label>
            <Select value={formData.category} onValueChange={(v) => handleInput('category', v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Event Date</Label>
              <Input type="date" value={formData.date} onChange={(e) => handleInput('date', e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Ticket Price (₹)</Label>
              <Input type="number" min="0" value={formData.price} onChange={(e) => handleInput('price', e.target.value)} />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Venue</Label>
            <Input value={formData.venue} onChange={(e) => handleInput('venue', e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={loading}>Cancel</Button>
          <Button onClick={handleSave} disabled={loading} className="bg-purple-600 hover:bg-purple-700">
            {loading ? 'Saving...' : 'Save Changes'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Delete Confirm Dialog ─────────────────────────────────────────────────────
function DeleteConfirmDialog({
  open,
  onClose,
  onConfirm,
  loading,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  loading: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Delete Event</DialogTitle>
          <DialogDescription>
            Are you sure you want to delete this event? This action cannot be undone and all associated data will be permanently removed.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose} disabled={loading}>Cancel</Button>
          <Button variant="destructive" onClick={onConfirm} disabled={loading}>
            {loading ? 'Deleting...' : 'Delete Event'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Main OrganizerDashboard ───────────────────────────────────────────────────
export default function OrganizerDashboard() {
  const navigate = useNavigate();
  const { user, signOut, getAccessToken } = useAuth();
  const [activeSection, setActiveSection] = useState<Section>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [events, setEvents] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [loadingBookings, setLoadingBookings] = useState(true);

  // Edit state
  const [editingEvent, setEditingEvent] = useState<any>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);

  // Delete state
  const [deletingEventId, setDeletingEventId] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    fetchEvents();
    fetchBookings();
  }, []);

  const fetchEvents = async () => {
    setLoadingEvents(true);
    try {
      const accessToken = await getAccessToken();
      const res = await fetch(`${API_URL}/organizer-events`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) throw new Error('Failed to fetch events');
      const data = await res.json();
      setEvents(data.events || []);
    } catch (error: any) {
      console.error('Error fetching events:', error);
      toast.error('Failed to load events');
    } finally {
      setLoadingEvents(false);
    }
  };

  const fetchBookings = async () => {
    setLoadingBookings(true);
    try {
      const accessToken = await getAccessToken();
      const res = await fetch(`${API_URL}/organizer-bookings`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) throw new Error('Failed to fetch bookings');
      const data = await res.json();
      setBookings(data.bookings || []);
    } catch (error: any) {
      console.error('Error fetching bookings:', error);
      toast.error('Failed to load bookings');
    } finally {
      setLoadingBookings(false);
    }
  };

  const handleDeleteEvent = async () => {
    if (!deletingEventId) return;
    setDeleteLoading(true);
    try {
      const accessToken = await getAccessToken();
      const res = await fetch(`${API_URL}/events/${deletingEventId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to delete event');
      }
      setEvents((prev) => prev.filter((e) => e.id !== deletingEventId));
      toast.success('Event deleted successfully');
    } catch (error: any) {
      console.error('Delete event error:', error);
      toast.error(error.message || 'Failed to delete event');
    } finally {
      setDeleteLoading(false);
      setDeleteDialogOpen(false);
      setDeletingEventId(null);
    }
  };

  const handleEditSave = (updated: any) => {
    setEvents((prev) => prev.map((e) => (e.id === updated.id ? { ...e, ...updated } : e)));
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const navItems = [
    { id: 'dashboard' as Section, label: 'Dashboard', icon: LayoutDashboard },
    { id: 'create-event' as Section, label: 'Create Event', icon: Plus },
    { id: 'my-events' as Section, label: 'My Events', icon: CalendarDays },
    { id: 'bookings' as Section, label: 'Bookings', icon: Ticket },
    { id: 'profile' as Section, label: 'Profile', icon: User },
  ];

  const sectionTitle: Record<Section, string> = {
    'dashboard': 'Dashboard Overview',
    'create-event': 'Create Event',
    'my-events': 'My Events',
    'bookings': 'Bookings',
    'profile': 'Profile',
  };

  const isLoading = loadingEvents || loadingBookings;

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      {/* Mobile overlay */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed lg:static inset-y-0 left-0 z-50 flex flex-col bg-slate-900 transition-all duration-300
          ${mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          ${sidebarCollapsed ? 'w-16' : 'w-60'}
        `}
      >
        {/* Logo */}
        <div className={`flex items-center gap-3 px-4 py-5 border-b border-slate-800 ${sidebarCollapsed ? 'justify-center px-2' : ''}`}>
          <div className="w-8 h-8 rounded-lg bg-purple-600 flex items-center justify-center flex-shrink-0">
            <CalendarDays className="h-5 w-5 text-white" />
          </div>
          {!sidebarCollapsed && (
            <div>
              <span className="text-white font-bold text-base">EventHub</span>
              <p className="text-slate-500 text-[10px] -mt-0.5">Organizer Portal</p>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => (
            <NavItem
              key={item.id}
              icon={item.icon}
              label={item.label}
              active={activeSection === item.id}
              collapsed={sidebarCollapsed}
              onClick={() => {
                setActiveSection(item.id);
                setMobileSidebarOpen(false);
              }}
            />
          ))}
        </nav>

        {/* Bottom actions */}
        <div className={`px-3 pb-4 border-t border-slate-800 pt-3 space-y-1`}>
          {/* User info */}
          {!sidebarCollapsed && (
            <div className="flex items-center gap-3 px-3 py-2 mb-1">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-400 to-blue-500 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                {(user?.user_metadata?.name || user?.email || 'O').charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white text-xs font-medium truncate">{user?.user_metadata?.name || 'Organizer'}</p>
                <p className="text-slate-500 text-[10px] truncate">{user?.email}</p>
              </div>
            </div>
          )}

          <button
            onClick={() => navigate('/')}
            className={`flex items-center gap-3 px-3 py-2 rounded-xl w-full text-left text-slate-400 hover:bg-slate-800 hover:text-white transition-colors group relative ${sidebarCollapsed ? 'justify-center' : ''}`}
          >
            <Eye className="h-5 w-5 flex-shrink-0" />
            {!sidebarCollapsed && <span className="text-sm">Browse Events</span>}
            {sidebarCollapsed && (
              <span className="absolute left-full ml-2 px-2 py-1 bg-slate-700 text-white text-xs rounded-md opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-50">
                Browse Events
              </span>
            )}
          </button>

          <button
            onClick={handleSignOut}
            className={`flex items-center gap-3 px-3 py-2 rounded-xl w-full text-left text-slate-400 hover:bg-red-900/40 hover:text-red-400 transition-colors group relative ${sidebarCollapsed ? 'justify-center' : ''}`}
          >
            <LogOut className="h-5 w-5 flex-shrink-0" />
            {!sidebarCollapsed && <span className="text-sm">Sign Out</span>}
            {sidebarCollapsed && (
              <span className="absolute left-full ml-2 px-2 py-1 bg-slate-700 text-white text-xs rounded-md opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-50">
                Sign Out
              </span>
            )}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar */}
        <header className="bg-white border-b px-4 sm:px-6 h-16 flex items-center justify-between flex-shrink-0 shadow-sm">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden h-9 w-9"
              onClick={() => setMobileSidebarOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="hidden lg:flex h-9 w-9"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            >
              <Menu className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-base font-semibold">{sectionTitle[activeSection]}</h1>
              <p className="text-xs text-muted-foreground hidden sm:block">
                {activeSection === 'dashboard' && `${events.length} events · ${bookings.length} bookings`}
                {activeSection === 'my-events' && `${events.length} event${events.length !== 1 ? 's' : ''} total`}
                {activeSection === 'bookings' && `${bookings.length} booking${bookings.length !== 1 ? 's' : ''} total`}
                {activeSection === 'create-event' && 'Fill in details to publish'}
                {activeSection === 'profile' && user?.email}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {activeSection !== 'create-event' && (
              <Button
                size="sm"
                className="bg-purple-600 hover:bg-purple-700 gap-2 hidden sm:flex"
                onClick={() => setActiveSection('create-event')}
              >
                <Plus className="h-4 w-4" />
                Create Event
              </Button>
            )}
            <Button variant="ghost" size="icon" className="h-9 w-9 relative">
              <Bell className="h-5 w-5" />
              {bookings.length > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
              )}
            </Button>
          </div>
        </header>

        {/* Scrollable content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <div className="text-center space-y-3">
                <div className="w-10 h-10 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin mx-auto" />
                <p className="text-sm text-muted-foreground">Loading dashboard...</p>
              </div>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              {activeSection === 'dashboard' && (
                <DashboardSection
                  key="dashboard"
                  events={events}
                  bookings={bookings}
                  onNavigate={setActiveSection}
                />
              )}
              {activeSection === 'create-event' && (
                <CreateEventSection
                  key="create-event"
                  getAccessToken={getAccessToken}
                  onSuccess={() => {
                    fetchEvents();
                    setActiveSection('my-events');
                  }}
                />
              )}
              {activeSection === 'my-events' && (
                <MyEventsSection
                  key="my-events"
                  events={events}
                  onDelete={(id) => {
                    setDeletingEventId(id);
                    setDeleteDialogOpen(true);
                  }}
                  onEdit={(event) => {
                    setEditingEvent(event);
                    setEditDialogOpen(true);
                  }}
                />
              )}
              {activeSection === 'bookings' && (
                <BookingsSection key="bookings" bookings={bookings} />
              )}
              {activeSection === 'profile' && (
                <ProfileSection key="profile" user={user} events={events} bookings={bookings} />
              )}
            </AnimatePresence>
          )}
        </main>
      </div>

      {/* Edit Dialog */}
      {editingEvent && (
        <EditEventDialog
          event={editingEvent}
          open={editDialogOpen}
          onClose={() => { setEditDialogOpen(false); setEditingEvent(null); }}
          onSave={handleEditSave}
          getAccessToken={getAccessToken}
        />
      )}

      {/* Delete Dialog */}
      <DeleteConfirmDialog
        open={deleteDialogOpen}
        onClose={() => { setDeleteDialogOpen(false); setDeletingEventId(null); }}
        onConfirm={handleDeleteEvent}
        loading={deleteLoading}
      />
    </div>
  );
}

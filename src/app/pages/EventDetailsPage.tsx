import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import Navbar from '../components/Navbar';
import { Calendar, MapPin, User, Ticket, ArrowLeft } from 'lucide-react';
import { getEventById, createBooking, getBookingsCountForEvent, getTicketsSoldForEvent } from '../lib/database';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'sonner';
import { motion } from 'framer-motion';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../components/ui/dialog';
import { RadioGroup, RadioGroupItem } from '../components/ui/radio-group';

const categoryImages: Record<string, string> = {
  music: 'https://images.unsplash.com/photo-1767969457898-51d5e9cf81d2?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxsaXZlJTIwbXVzaWMlMjBwZXJmb3JtYW5jZSUyMHN0YWdlfGVufDF8fHx8MTc3MjYxOTA4M3ww&ixlib=rb-4.1.0&q=80&w=1080',
  workshops: 'https://images.unsplash.com/photo-1765438863717-49fca900f861?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxidXNpbmVzcyUyMHdvcmtzaG9wJTIwdHJhaW5pbmclMjBzZW1pbmFyfGVufDF8fHx8MTc3MjcyMTU1OXww&ixlib=rb-4.1.0&q=80&w=1080',
  comedy: 'https://images.unsplash.com/photo-1648237409808-aa4649c07ec8?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzdGFuZCUyMHVwJTIwY29tZWR5JTIwc2hvdyUyMG1pY3JvcGhvbmV8ZW58MXx8fHwxNzcyNzMwMDUwfDA&ixlib=rb-4.1.0&q=80&w=1080',
  festivals: 'https://images.unsplash.com/photo-1759911082543-7602ce5b4431?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxvdXRkb29yJTIwZmVzdGl2YWwlMjBjZWxlYnJhdGlvbiUyMGNvbG9yZnVsfGVufDF8fHx8MTc3MjczMDA1MHww&ixlib=rb-4.1.0&q=80&w=1080',
  tech: 'https://images.unsplash.com/photo-1762968269894-1d7e1ce8894e?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx0ZWNoJTIwY29uZmVyZW5jZSUyMHByZXNlbnRhdGlvbiUyMGF1ZGllbmNlfGVufDF8fHx8MTc3MjY3NzQzOHww&ixlib=rb-4.1.0&q=80&w=1080',
};

export default function EventDetailsPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [event, setEvent] = useState<any>(null);
  const [bookingsCount, setBookingsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [ticketCount, setTicketCount] = useState(1);
  const [booking, setBooking] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    fetchEvent();
  }, [eventId]);

  const fetchEvent = async () => {
    try {
      if (!eventId) return;
      const [eventData, count] = await Promise.all([
        getEventById(eventId),
        getTicketsSoldForEvent(eventId),
      ]);
      setEvent(eventData);
      setBookingsCount(count);
    } catch (error) {
      console.error('Error fetching event:', error);
      toast.error('Failed to load event details');
    } finally {
      setLoading(false);
    }
  };

  // const handleBooking = async () => {
  //   if (!user) {
  //     toast.error('Please login to book tickets');
  //     navigate('/login');
  //     return;
  //   }

  //   if (!event) return;

  //   setBooking(true);
  //   try {
  //     await createBooking({
  //       event_id: event.id,
  //       user_id: user.id,
  //       user_name: user.user_metadata?.name || user.email,
  //       user_email: user.email,
  //       ticket_count: ticketCount,
  //       total_price: event.price * ticketCount,
  //     });

  //     toast.success('Ticket booked successfully!');
  //     navigate('/dashboard');
  //   } catch (error: any) {
  //     console.error('Booking error:', error);
  //     toast.error(error.message || 'Failed to book ticket');
  //   } finally {
  //     setBooking(false);
  //   }
  // };
  //opening the modal and simulating transaction
  const handleBooking = () => {
    if (!user) {
      toast.error('Please login to book tickets');
      navigate('/login');
      return;
    }
    setIsPaymentModalOpen(true); // Open the mock payment screen
  };

  const handleMockPayment = async () => {
    setIsProcessing(true);
    
    // Simulate a 2-second payment gateway delay
    await new Promise((resolve) => setTimeout(resolve, 2000));

    try {
      // Now that "payment" is done, create the actual booking in Supabase
      await createBooking({
        event_id: event.id,
        user_id: user.id,
        user_name: user.user_metadata?.name || user.email,
        user_email: user.email,
        ticket_count: ticketCount,
        total_price: event.price * ticketCount,
      });

      toast.success(`Payment via ${paymentMethod.toUpperCase()} Successful!`);
      setIsPaymentModalOpen(false);
      navigate('/dashboard'); // Or wherever you want them to go after booking
    } catch (error: any) {
      toast.error(error.message || 'Booking failed');
    } finally {
      setIsProcessing(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="flex items-center justify-center py-12">
          <div className="text-lg">Loading event details...</div>
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="flex flex-col items-center justify-center py-12">
          <p className="text-lg mb-4">Event not found</p>
          <Button onClick={() => navigate('/')}>Go to Home</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Button
          variant="ghost"
          className="mb-6 gap-2"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Event Details */}
          <div className="lg:col-span-2 space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="relative h-96 rounded-xl overflow-hidden">
                <img
                  src={event.poster_url || categoryImages[event.category] || categoryImages.music}
                  alt={event.name}
                  className="w-full h-full object-cover"
                />
                <Badge className="absolute top-4 right-4 bg-white text-black hover:bg-white">
                  {event.category}
                </Badge>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <h1 className="text-3xl md:text-4xl font-bold mb-4">{event.name}</h1>

              <div className="space-y-3 text-muted-foreground mb-6">
                <div className="flex items-center gap-3">
                  <Calendar className="h-5 w-5" />
                  <span className="text-lg">{formatDate(event.date)}</span>
                </div>
                <div className="flex items-center gap-3">
                  <MapPin className="h-5 w-5" />
                  <span className="text-lg">{event.venue}</span>
                </div>
                <div className="flex items-center gap-3">
                  <User className="h-5 w-5" />
                  <span className="text-lg">Organized by {event.organizer_name || 'Event Organizer'}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Ticket className="h-5 w-5" />
                  <span className="text-lg">{bookingsCount} tickets booked</span>
                </div>
              </div>

              <div>
                <h2 className="text-xl font-semibold mb-3">About this event</h2>
                <p className="text-muted-foreground leading-relaxed">
                  {event.description || 'No description available for this event.'}
                </p>
              </div>
            </motion.div>
          </div>

          {/* Booking Card */}
          <div className="lg:col-span-1">
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
            >
              <Card className="sticky top-24 shadow-lg">
                <CardContent className="p-6">
                  <div className="mb-6">
                    <div className="text-3xl font-bold mb-1">₹{event.price}</div>
                    <div className="text-sm text-muted-foreground">per ticket</div>
                  </div>

                  <div className="space-y-4 mb-6">
                    <div className="space-y-2">
                      <Label htmlFor="tickets">Number of Tickets</Label>
                      <Input
                        id="tickets"
                        type="number"
                        min="1"
                        max="10"
                        value={ticketCount}
                        onChange={(e) => setTicketCount(parseInt(e.target.value) || 1)}
                      />
                    </div>

                    <div className="border-t pt-4">
                      <div className="flex justify-between items-center text-lg font-semibold">
                        <span>Total</span>
                        <span>₹{event.price * ticketCount}</span>
                      </div>
                    </div>
                  </div>

                  <Button
                    className="w-full"
                    size="lg"
                    onClick={handleBooking}
                    disabled={booking}
                  >
                    {booking ? 'Booking...' : 'Book Tickets'}
                  </Button>

                  {!user && (
                    <p className="text-xs text-center text-muted-foreground mt-4">
                      You need to be logged in to book tickets
                    </p>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>
      </div>
      {/* Payment Simulation Modal */}
      <Dialog open={isPaymentModalOpen} onOpenChange={setIsPaymentModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Complete Payment</DialogTitle>
            <DialogDescription>
              Select your preferred payment method to book {ticketCount} ticket(s).
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod}>
              <div className="flex items-center space-x-3 border p-3 rounded-lg cursor-pointer hover:bg-slate-50">
                <RadioGroupItem value="upi" id="upi" />
                <Label htmlFor="upi" className="flex-1 cursor-pointer">UPI (GPay, PhonePe, Paytm)</Label>
              </div>
              <div className="flex items-center space-x-3 border p-3 rounded-lg cursor-pointer hover:bg-slate-50">
                <RadioGroupItem value="card" id="card" />
                <Label htmlFor="card" className="flex-1 cursor-pointer">Credit / Debit Card</Label>
              </div>
              <div className="flex items-center space-x-3 border p-3 rounded-lg cursor-pointer hover:bg-slate-50">
                <RadioGroupItem value="netbanking" id="netbanking" />
                <Label htmlFor="netbanking" className="flex-1 cursor-pointer">Net Banking</Label>
              </div>
            </RadioGroup>
            
            <div className="bg-slate-50 p-3 rounded-lg">
              <div className="flex justify-between text-sm font-medium">
                <span>Payable Amount:</span>
                <span>₹{event.price * ticketCount}</span>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsPaymentModalOpen(false)} disabled={isProcessing}>
              Cancel
            </Button>
            <Button 
              className="bg-purple-600 hover:bg-purple-700" 
              onClick={handleMockPayment} 
              disabled={isProcessing}
            >
              {isProcessing ? "Processing..." : `Pay ₹${event.price * ticketCount}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
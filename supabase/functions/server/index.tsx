import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import * as kv from "./kv_store.tsx";
import { createClient } from "jsr:@supabase/supabase-js@2";

const app = new Hono();

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Initialize Supabase clients
const getSupabaseAdmin = () => createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
);

const getSupabaseClient = () => createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_ANON_KEY') ?? '',
);

// Initialize storage bucket on startup
const initializeStorage = async () => {
  const supabase = getSupabaseAdmin();
  const bucketName = 'make-67963471-event-posters';
  
  const { data: buckets } = await supabase.storage.listBuckets();
  const bucketExists = buckets?.some(bucket => bucket.name === bucketName);
  
  if (!bucketExists) {
    await supabase.storage.createBucket(bucketName, {
      public: false,
      fileSizeLimit: 5242880 // 5MB
    });
    console.log(`Created storage bucket: ${bucketName}`);
  }
};

// Initialize storage on startup
initializeStorage().catch(console.error);

// Health check endpoint
app.get("/make-server-67963471/health", (c) => {
  return c.json({ status: "ok" });
});

// ==================== AUTH ROUTES ====================

// Sign up endpoint
app.post("/make-server-67963471/signup", async (c) => {
  try {
    const { email, password, name, role } = await c.req.json();
    
    if (!email || !password || !name || !role) {
      return c.json({ error: 'Email, password, name, and role are required' }, 400);
    }
    
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      user_metadata: { name, role }, // role: 'user' or 'organizer'
      // Automatically confirm the user's email since an email server hasn't been configured.
      email_confirm: true
    });
    
    if (error) {
      console.log(`Sign up error: ${error.message}`);
      return c.json({ error: error.message }, 400);
    }
    
    return c.json({ user: data.user });
  } catch (error) {
    console.log(`Sign up error: ${error}`);
    return c.json({ error: 'Sign up failed' }, 500);
  }
});

// Get current user info
app.get("/make-server-67963471/user", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const supabase = getSupabaseAdmin();
    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    
    if (error || !user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    return c.json({ user });
  } catch (error) {
    console.log(`Get user error: ${error}`);
    return c.json({ error: 'Failed to get user' }, 500);
  }
});

// ==================== EVENT ROUTES ====================

// Get all events or events by category
app.get("/make-server-67963471/events", async (c) => {
  try {
    const category = c.req.query('category');
    const events = await kv.getByPrefix('event:');
    
    let filteredEvents = events;
    if (category && category !== 'all') {
      filteredEvents = events.filter((event: any) => event.category === category);
    }
    
    return c.json({ events: filteredEvents });
  } catch (error) {
    console.log(`Get events error: ${error}`);
    return c.json({ error: 'Failed to get events' }, 500);
  }
});

// Get single event by ID
app.get("/make-server-67963471/events/:id", async (c) => {
  try {
    const id = c.req.param('id');
    const event = await kv.get(`event:${id}`);
    
    if (!event) {
      return c.json({ error: 'Event not found' }, 404);
    }
    
    // Get signed URL for poster if it exists
    if (event.posterPath) {
      const supabase = getSupabaseAdmin();
      const { data } = await supabase.storage
        .from('make-67963471-event-posters')
        .createSignedUrl(event.posterPath, 3600); // 1 hour expiry
      
      if (data) {
        event.posterUrl = data.signedUrl;
      }
    }
    
    return c.json({ event });
  } catch (error) {
    console.log(`Get event error: ${error}`);
    return c.json({ error: 'Failed to get event' }, 500);
  }
});

// Create new event (organizers only)
app.post("/make-server-67963471/events", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const supabase = getSupabaseAdmin();
    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    
    if (authError || !user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    // Check if user is an organizer
    if (user.user_metadata?.role !== 'organizer') {
      return c.json({ error: 'Only organizers can create events' }, 403);
    }
    
    const eventData = await c.req.json();
    const eventId = crypto.randomUUID();
    
    const event = {
      id: eventId,
      ...eventData,
      organizerId: user.id,
      organizerName: user.user_metadata?.name,
      createdAt: new Date().toISOString(),
      bookingsCount: 0
    };
    
    await kv.set(`event:${eventId}`, event);
    
    // Add to organizer's events
    const organizerEvents = await kv.get(`organizer-events:${user.id}`) || [];
    organizerEvents.push(eventId);
    await kv.set(`organizer-events:${user.id}`, organizerEvents);
    
    return c.json({ event });
  } catch (error) {
    console.log(`Create event error: ${error}`);
    return c.json({ error: 'Failed to create event' }, 500);
  }
});

// Upload event poster
app.post("/make-server-67963471/upload-poster", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const supabase = getSupabaseAdmin();
    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    
    if (authError || !user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const formData = await c.req.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      return c.json({ error: 'No file provided' }, 400);
    }
    
    const fileExt = file.name.split('.').pop();
    const fileName = `${user.id}/${crypto.randomUUID()}.${fileExt}`;
    
    const fileBuffer = await file.arrayBuffer();
    const { data, error } = await supabase.storage
      .from('make-67963471-event-posters')
      .upload(fileName, fileBuffer, {
        contentType: file.type,
        upsert: false
      });
    
    if (error) {
      console.log(`Upload poster error: ${error.message}`);
      return c.json({ error: 'Failed to upload poster' }, 500);
    }
    
    // Get signed URL
    const { data: urlData } = await supabase.storage
      .from('make-67963471-event-posters')
      .createSignedUrl(fileName, 3600);
    
    return c.json({ 
      path: fileName,
      url: urlData?.signedUrl 
    });
  } catch (error) {
    console.log(`Upload poster error: ${error}`);
    return c.json({ error: 'Failed to upload poster' }, 500);
  }
});

// ==================== BOOKING ROUTES ====================

// Book a ticket
app.post("/make-server-67963471/bookings", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const supabase = getSupabaseAdmin();
    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    
    if (authError || !user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const { eventId, ticketCount } = await c.req.json();
    
    if (!eventId || !ticketCount) {
      return c.json({ error: 'Event ID and ticket count are required' }, 400);
    }
    
    const event = await kv.get(`event:${eventId}`);
    if (!event) {
      return c.json({ error: 'Event not found' }, 404);
    }
    
    const bookingId = crypto.randomUUID();
    const booking = {
      id: bookingId,
      userId: user.id,
      userName: user.user_metadata?.name,
      userEmail: user.email,
      eventId,
      eventName: event.name,
      eventDate: event.date,
      eventVenue: event.venue,
      ticketCount,
      totalPrice: event.price * ticketCount,
      status: 'confirmed',
      bookedAt: new Date().toISOString()
    };
    
    await kv.set(`booking:${bookingId}`, booking);
    
    // Add to user's bookings
    const userBookings = await kv.get(`user-bookings:${user.id}`) || [];
    userBookings.push(bookingId);
    await kv.set(`user-bookings:${user.id}`, userBookings);

    // Add to event's bookings (for organizer view)
    const eventBookings = await kv.get(`event-bookings:${eventId}`) || [];
    eventBookings.push(bookingId);
    await kv.set(`event-bookings:${eventId}`, eventBookings);
    
    // Update event bookings count
    event.bookingsCount = (event.bookingsCount || 0) + ticketCount;
    await kv.set(`event:${eventId}`, event);
    
    return c.json({ booking });
  } catch (error) {
    console.log(`Create booking error: ${error}`);
    return c.json({ error: 'Failed to create booking' }, 500);
  }
});

// Get user's bookings
app.get("/make-server-67963471/user-bookings", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const supabase = getSupabaseAdmin();
    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    
    if (authError || !user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const bookingIds = await kv.get(`user-bookings:${user.id}`) || [];
    const bookings = await kv.mget(bookingIds.map((id: string) => `booking:${id}`));
    
    return c.json({ bookings });
  } catch (error) {
    console.log(`Get user bookings error: ${error}`);
    return c.json({ error: 'Failed to get bookings' }, 500);
  }
});

// Get organizer's events with stats
app.get("/make-server-67963471/organizer-events", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const supabase = getSupabaseAdmin();
    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    
    if (authError || !user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const eventIds = await kv.get(`organizer-events:${user.id}`) || [];
    const events = await kv.mget(eventIds.map((id: string) => `event:${id}`));
    
    // Get signed URLs for posters
    const supabaseClient = getSupabaseAdmin();
    for (const event of events) {
      if (event && event.posterPath) {
        const { data } = await supabaseClient.storage
          .from('make-67963471-event-posters')
          .createSignedUrl(event.posterPath, 3600);
        
        if (data) {
          event.posterUrl = data.signedUrl;
        }
      }
    }
    
    return c.json({ events: events.filter(Boolean) });
  } catch (error) {
    console.log(`Get organizer events error: ${error}`);
    return c.json({ error: 'Failed to get events' }, 500);
  }
});

// Get categories
app.get("/make-server-67963471/categories", async (c) => {
  const categories = [
    { id: 'music', name: 'Music', icon: 'music' },
    { id: 'workshops', name: 'Workshops', icon: 'briefcase' },
    { id: 'comedy', name: 'Stand-up Comedy', icon: 'laugh' },
    { id: 'festivals', name: 'Festivals', icon: 'party-popper' },
    { id: 'tech', name: 'Tech Events', icon: 'laptop' }
  ];
  
  return c.json({ categories });
});

// Delete event (organizers only)
app.delete("/make-server-67963471/events/:id", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const supabase = getSupabaseAdmin();
    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);

    if (authError || !user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    if (user.user_metadata?.role !== 'organizer') {
      return c.json({ error: 'Only organizers can delete events' }, 403);
    }

    const id = c.req.param('id');
    const event = await kv.get(`event:${id}`);

    if (!event) {
      return c.json({ error: 'Event not found' }, 404);
    }

    if (event.organizerId !== user.id) {
      return c.json({ error: 'You can only delete your own events' }, 403);
    }

    // Delete the event
    await kv.del(`event:${id}`);

    // Remove from organizer's event list
    const organizerEvents = await kv.get(`organizer-events:${user.id}`) || [];
    const updatedOrganizerEvents = organizerEvents.filter((eid: string) => eid !== id);
    await kv.set(`organizer-events:${user.id}`, updatedOrganizerEvents);

    // Delete event poster from storage if exists
    if (event.posterPath) {
      await supabase.storage.from('make-67963471-event-posters').remove([event.posterPath]);
    }

    console.log(`Deleted event: ${id} by organizer: ${user.id}`);
    return c.json({ success: true });
  } catch (error) {
    console.log(`Delete event error: ${error}`);
    return c.json({ error: 'Failed to delete event' }, 500);
  }
});

// Update event (organizers only)
app.put("/make-server-67963471/events/:id", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const supabase = getSupabaseAdmin();
    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);

    if (authError || !user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    if (user.user_metadata?.role !== 'organizer') {
      return c.json({ error: 'Only organizers can update events' }, 403);
    }

    const id = c.req.param('id');
    const existingEvent = await kv.get(`event:${id}`);

    if (!existingEvent) {
      return c.json({ error: 'Event not found' }, 404);
    }

    if (existingEvent.organizerId !== user.id) {
      return c.json({ error: 'You can only update your own events' }, 403);
    }

    const updates = await c.req.json();
    const updatedEvent = {
      ...existingEvent,
      ...updates,
      id: existingEvent.id,
      organizerId: existingEvent.organizerId,
      organizerName: existingEvent.organizerName,
      createdAt: existingEvent.createdAt,
      bookingsCount: existingEvent.bookingsCount,
      updatedAt: new Date().toISOString(),
    };

    await kv.set(`event:${id}`, updatedEvent);
    console.log(`Updated event: ${id} by organizer: ${user.id}`);
    return c.json({ event: updatedEvent });
  } catch (error) {
    console.log(`Update event error: ${error}`);
    return c.json({ error: 'Failed to update event' }, 500);
  }
});

// Get all bookings for organizer's events
app.get("/make-server-67963471/organizer-bookings", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const supabase = getSupabaseAdmin();
    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);

    if (authError || !user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    if (user.user_metadata?.role !== 'organizer') {
      return c.json({ error: 'Only organizers can view event bookings' }, 403);
    }

    // Get all event IDs for this organizer
    const eventIds = await kv.get(`organizer-events:${user.id}`) || [];

    // Get all booking IDs for all events
    const allBookingIds: string[] = [];
    for (const eventId of eventIds) {
      const eventBookingIds = await kv.get(`event-bookings:${eventId}`) || [];
      allBookingIds.push(...eventBookingIds);
    }

    // Fetch all bookings
    const bookings = allBookingIds.length > 0
      ? await kv.mget(allBookingIds.map((id: string) => `booking:${id}`))
      : [];

    const validBookings = bookings.filter(Boolean);
    console.log(`Fetched ${validBookings.length} bookings for organizer: ${user.id}`);
    return c.json({ bookings: validBookings });
  } catch (error) {
    console.log(`Get organizer bookings error: ${error}`);
    return c.json({ error: 'Failed to get organizer bookings' }, 500);
  }
});

Deno.serve(app.fetch);
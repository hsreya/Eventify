import { supabase } from './supabase';

// ─── Custom Users ───────────────────────────────────────────────────────────────

export interface UserProfile {
    id: string;
    name: string;
    email: string;
    password?: string;
    role: 'user' | 'organizer';
    created_at?: string;
}

export const createCustomUser = async (user: Omit<UserProfile, 'id' | 'created_at'>) => {
    const { data, error } = await supabase
        .from('users')
        .insert([{ ...user }])
        .select()
        .single();

    if (error) {
        if (error.code === '23505') { // Unique violation
            throw new Error('Email already exists');
        }
        throw error;
    }
    return data;
};

export const verifyCustomUser = async (email: string, password: string): Promise<UserProfile> => {
    const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('email', email)
        .single();

    if (error || !data) {
        throw new Error('Invalid email or password');
    }

    if (data.password !== password) {
        throw new Error('Invalid email or password');
    }

    return data;
};

export const getCustomUserById = async (id: string): Promise<UserProfile | null> => {
    const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', id)
        .single();

    if (error) return null;
    return data;
};


// ─── Categories ─────────────────────────────────────────────────────────────────

export async function getCategories() {
    const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('name');
    if (error) throw error;
    return data || [];
}

// ─── Events ─────────────────────────────────────────────────────────────────────

export async function getEvents(category?: string) {
    let query = supabase
        .from('events')
        .select('*')
        .order('date', { ascending: true });

    if (category) {
        query = query.eq('category', category);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
}

export async function getEventById(eventId: string) {
    const { data, error } = await supabase
        .from('events')
        .select('*')
        .eq('id', eventId)
        .single();
    if (error) throw error;
    return data;
}

export async function getOrganizerEvents(organizerId: string) {
    const { data, error } = await supabase
        .from('events')
        .select('*')
        .eq('organizer_id', organizerId)
        .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
}

export async function createEvent(eventData: {
    name: string;
    description?: string;
    category: string;
    date: string;
    venue: string;
    price: number;
    total_tickets?: number | null;
    poster_url?: string;
    organizer_id: string;
    organizer_name?: string;
}) {
    const { data, error } = await supabase
        .from('events')
        .insert(eventData)
        .select()
        .single();
    if (error) throw error;
    return data;
}

export async function updateEvent(
    eventId: string,
    updates: {
        name?: string;
        description?: string;
        category?: string;
        date?: string;
        venue?: string;
        price?: number;
    }
) {
    const { data, error } = await supabase
        .from('events')
        .update(updates)
        .eq('id', eventId)
        .select()
        .single();
    if (error) throw error;
    return data;
}

export async function deleteEvent(eventId: string) {
    const { error } = await supabase.from('events').delete().eq('id', eventId);
    if (error) throw error;
}

// ─── Bookings ───────────────────────────────────────────────────────────────────

export async function createBooking(bookingData: {
    event_id: string;
    user_id: string;
    user_name?: string;
    user_email?: string;
    ticket_count: number;
    total_price: number;
}) {
    const { data, error } = await supabase
        .from('bookings')
        .insert({ ...bookingData, status: 'confirmed' })
        .select()
        .single();
    if (error) throw error;
    return data;
}

export async function getUserBookings(userId: string) {
    const { data, error } = await supabase
        .from('bookings')
        .select(`
      *,
      events (
        id,
        name,
        date,
        venue,
        category,
        poster_url,
        price
      )
    `)
        .eq('user_id', userId)
        .order('booked_at', { ascending: false });
    if (error) throw error;
    return (data || []).map((b: any) => ({
        id: b.id,
        eventId: b.event_id,
        eventName: b.events?.name || 'Unknown Event',
        eventDate: b.events?.date,
        eventVenue: b.events?.venue,
        eventCategory: b.events?.category,
        ticketCount: b.ticket_count,
        totalPrice: b.total_price,
        status: b.status,
        bookedAt: b.booked_at,
    }));
}

export async function getOrganizerBookings(organizerId: string) {
    // First get all organizer's event IDs
    const { data: events, error: eventsError } = await supabase
        .from('events')
        .select('id, name, date, price')
        .eq('organizer_id', organizerId);
    if (eventsError) throw eventsError;

    const eventIds = (events || []).map((e: any) => e.id);
    if (eventIds.length === 0) return [];

    const { data: bookings, error: bookingsError } = await supabase
        .from('bookings')
        .select('*')
        .in('event_id', eventIds)
        .order('booked_at', { ascending: false });
    if (bookingsError) throw bookingsError;

    const eventMap = Object.fromEntries((events || []).map((e: any) => [e.id, e]));

    return (bookings || []).map((b: any) => ({
        id: b.id,
        eventId: b.event_id,
        eventName: eventMap[b.event_id]?.name || 'Unknown',
        eventDate: eventMap[b.event_id]?.date,
        userName: b.user_name || 'Unknown',
        userEmail: b.user_email,
        ticketCount: b.ticket_count,
        totalPrice: b.total_price,
        status: b.status,
        bookedAt: b.booked_at,
    }));
}

// export async function getBookingsCountForEvent(eventId: string) {
//     const { count, error } = await supabase
//         .from('bookings')
//         .select('*', { count: 'exact', head: true })
//         .eq('event_id', eventId);
//     if (error) return 0;
//     return count || 0;
// }
// ─── Bookings Aggregation ───────────────────────────────────────────────────────

/**
 * FIX: This now sums the 'ticket_count' column instead of counting rows.
 * If 2 people buy 3 tickets each, this returns 6.
 */
export async function getTicketsSoldForEvent(eventId: string) {
    const { data, error } = await supabase
        .from('bookings')
        .select('ticket_count')
        .eq('event_id', eventId);

    if (error) {
        console.error('Error summing tickets:', error);
        return 0;
    }

    // Sum up the ticket_count from all returned rows
    return (data || []).reduce((sum, b) => sum + (Number(b.ticket_count) || 0), 0);
}

/** * Keep this if you still need to know how many distinct checkout 
 * transactions occurred, but use the function above for "Tickets Sold".
 */
export async function getBookingsCountForEvent(eventId: string) {
    const { count, error } = await supabase
        .from('bookings')
        .select('*', { count: 'exact', head: true })
        .eq('event_id', eventId);
    if (error) return 0;
    return count || 0;
}

// ─── Storage ────────────────────────────────────────────────────────────────────

export async function uploadPoster(file: File, userId: string) {
    const ext = file.name.split('.').pop();
    const fileName = `${userId}/${Date.now()}.${ext}`;

    const { data, error } = await supabase.storage
        .from('event-posters')
        .upload(fileName, file);

    if (error) throw error;

    const { data: urlData } = supabase.storage
        .from('event-posters')
        .getPublicUrl(data.path);

    return urlData.publicUrl;
}

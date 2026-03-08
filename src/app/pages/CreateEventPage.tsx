import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import Navbar from '../components/Navbar';
import { Upload, X, ArrowLeft } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

export default function CreateEventPage() {
  const navigate = useNavigate();
  const { getAccessToken } = useAuth();
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);
  const [posterFile, setPosterFile] = useState<File | null>(null);
  const [posterPreview, setPosterPreview] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: '',
    date: '',
    venue: '',
    price: '',
  });

  useEffect(() => {
    fetchCategories();
  }, []);

  // const fetchCategories = async () => {
  //   try {
  //     const response = await fetch(`${API_URL}/categories`, {
  //       headers: { 'Authorization': `Bearer ${await getAccessToken()}` },
  //     });
  //     const data = await response.json();
  //     setCategories(data.categories || []);
  //   } catch (error) {
  //     console.error('Error fetching categories:', error);
  //   }
  // };
  const fetchCategories = async () => {
    // We'll use a static list to ensure the form works immediately
    const dummyCategories = [
      { id: 'music', name: 'Music Concerts' },
      { id: 'workshop', name: 'Workshops' },
      { id: 'comedy', name: 'Stand-up Comedy' },
      { id: 'festivals', name: 'Festivals' },
      { id: 'tech', name: 'Tech Events' }
    ];
    setCategories(dummyCategories);
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handlePosterChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5242880) { // 5MB
        toast.error('File size should be less than 5MB');
        return;
      }
      setPosterFile(file);
      setPosterPreview(URL.createObjectURL(file));
    }
  };

  const removePoster = () => {
    setPosterFile(null);
    setPosterPreview(null);
  };

  // const handleSubmit = async (e: React.FormEvent) => {
  //   e.preventDefault();

  //   if (!formData.name || !formData.category || !formData.date || !formData.venue || !formData.price) {
  //     toast.error('Please fill in all required fields');
  //     return;
  //   }

  //   setLoading(true);

  //   try {
  //     const accessToken = await getAccessToken();
  //     let posterPath = '';

  //     // Upload poster if selected
  //     if (posterFile) {
  //       const posterFormData = new FormData();
  //       posterFormData.append('file', posterFile);

  //       const uploadResponse = await fetch(`${API_URL}/upload-poster`, {
  //         method: 'POST',
  //         headers: {
  //           'Authorization': `Bearer ${accessToken}`,
  //         },
  //         body: posterFormData,
  //       });

  //       if (!uploadResponse.ok) {
  //         throw new Error('Failed to upload poster');
  //       }

  //       const uploadData = await uploadResponse.json();
  //       posterPath = uploadData.path;
  //     }

  //     // Create event
  //     const eventData = {
  //       name: formData.name,
  //       description: formData.description,
  //       category: formData.category,
  //       date: formData.date,
  //       venue: formData.venue,
  //       price: parseFloat(formData.price),
  //       posterPath,
  //     };

  //     const response = await fetch(`${API_URL}/events`, {
  //       method: 'POST',
  //       headers: {
  //         'Content-Type': 'application/json',
  //         'Authorization': `Bearer ${accessToken}`,
  //       },
  //       body: JSON.stringify(eventData),
  //     });

  //     if (!response.ok) {
  //       throw new Error('Failed to create event');
  //     }

  //     toast.success('Event created successfully!');
  //     navigate('/organizer');
  //   } catch (error: any) {
  //     console.error('Create event error:', error);
  //     toast.error(error.message || 'Failed to create event');
  //   } finally {
  //     setLoading(false);
  //   }
  // };
  // const handleSubmit = async (e: React.FormEvent) => {
  //   e.preventDefault();

  //   if (!formData.name || !formData.category || !formData.date || !formData.venue || !formData.price) {
  //     toast.error('Please fill in all required fields');
  //     return;
  //   }

  //   setLoading(true);

  //   try {
  //     let finalPosterUrl = '';

  //     // 1. Upload to Supabase Storage
  //     if (posterFile) {
  //       const fileExt = posterFile.name.split('.').pop();
  //       const fileName = `${Math.random()}.${fileExt}`;
  //       const filePath = `${fileName}`;

  //       const { data: uploadData, error: uploadError } = await supabase.storage
  //         .from('event-posters')
  //         .upload(filePath, posterFile);

  //       if (uploadError) throw uploadError;

  //       // Get the Public URL
  //       const { data: { publicUrl } } = supabase.storage
  //         .from('event-posters')
  //         .getPublicUrl(filePath);

  //       finalPosterUrl = publicUrl;
  //     }

  //     // 2. Get the current user
  //     const { data: { user } } = await supabase.auth.getUser();

  //     // 3. Create event in the 'events' table
  //     const { error } = await supabase
  //       .from('events')
  //       .insert([
  //         {
  //           title: formData.name,
  //           description: formData.description,
  //           category: formData.category,
  //           date_time: formData.date,
  //           venue: formData.venue,
  //           price: parseFloat(formData.price),
  //           poster_url: finalPosterUrl,
  //           organizer_id: user?.id,
  //         }
  //       ]);

  //     if (error) throw error;

  //     toast.success('Event published successfully!');
  //     navigate('/organizer');
  //   } catch (error: any) {
  //     console.error('Create event error:', error);
  //     toast.error(error.message || 'Failed to create event');
  //   } finally {
  //     setLoading(false);
  //   }
  // };
  const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  if (!formData.name || !formData.category || !formData.date || !formData.venue || !formData.price) {
    toast.error('Please fill in all required fields');
    return;
  }

  setLoading(true);

  try {
    let finalPosterUrl = '';

    // 1. UPLOAD DIRECTLY TO SUPABASE STORAGE (No more /upload-poster fetch!)
    if (posterFile) {
      const fileExt = posterFile.name.split('.').pop();
      const fileName = `${Math.random()}.${fileExt}`;
      
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('event-posters')
        .upload(fileName, posterFile);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('event-posters')
        .getPublicUrl(fileName);

      finalPosterUrl = publicUrl;
    }

    // 2. GET USER & SAVE TO DB
    const { data: { user } } = await supabase.auth.getUser();

    const { error } = await supabase
      .from('events')
      .insert([{
        title: formData.name,
        description: formData.description,
        category: formData.category,
        date_time: formData.date,
        venue: formData.venue,
        price: parseFloat(formData.price),
        poster_url: finalPosterUrl,
        organizer_id: user?.id
      }]);

    if (error) throw error;

    toast.success('Event published successfully!');
    navigate('/organizer');
  } catch (error: any) {
    console.error('Submission Error:', error);
    toast.error(error.message || 'Failed to publish event');
  } finally {
    setLoading(false);
  }
};

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Button
          variant="ghost"
          className="mb-6 gap-2"
          onClick={() => navigate('/organizer')}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Button>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="text-2xl">Create New Event</CardTitle>
              <CardDescription>
                Fill in the details below to create your event
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Event Poster */}
                <div className="space-y-2">
                  <Label>Event Poster</Label>
                  <div className="border-2 border-dashed rounded-lg p-6">
                    {posterPreview ? (
                      <div className="relative">
                        <img
                          src={posterPreview}
                          alt="Poster preview"
                          className="w-full h-64 object-cover rounded-lg"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="icon"
                          className="absolute top-2 right-2"
                          onClick={removePoster}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center cursor-pointer">
                        <Upload className="h-12 w-12 text-muted-foreground mb-2" />
                        <span className="text-sm text-muted-foreground mb-1">
                          Click to upload event poster
                        </span>
                        <span className="text-xs text-muted-foreground">
                          PNG, JPG up to 5MB
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handlePosterChange}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>
                </div>

                {/* Event Name */}
                <div className="space-y-2">
                  <Label htmlFor="name">Event Name *</Label>
                  <Input
                    id="name"
                    placeholder="e.g., Summer Music Festival 2026"
                    value={formData.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    required
                  />
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    placeholder="Tell attendees what makes your event special..."
                    rows={4}
                    value={formData.description}
                    onChange={(e) => handleInputChange('description', e.target.value)}
                  />
                </div>

                {/* Category */}
                <div className="space-y-2">
                  <Label htmlFor="category">Category *</Label>
                  <Select
                    value={formData.category}
                    onValueChange={(value) => handleInputChange('category', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((category) => (
                        <SelectItem key={category.id} value={category.id}>
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Date and Venue */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="date">Event Date *</Label>
                    <Input
                      id="date"
                      type="date"
                      value={formData.date}
                      onChange={(e) => handleInputChange('date', e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="price">Ticket Price (₹) *</Label>
                    <Input
                      id="price"
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                      value={formData.price}
                      onChange={(e) => handleInputChange('price', e.target.value)}
                      required
                    />
                  </div>
                </div>

                {/* Venue */}
                <div className="space-y-2">
                  <Label htmlFor="venue">Venue *</Label>
                  <Input
                    id="venue"
                    placeholder="e.g., Madison Square Garden, New York"
                    value={formData.venue}
                    onChange={(e) => handleInputChange('venue', e.target.value)}
                    required
                  />
                </div>

                {/* Submit Button */}
                <div className="flex gap-3 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1"
                    onClick={() => navigate('/organizer')}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="flex-1"
                    disabled={loading}
                  >
                    {loading ? 'Creating Event...' : 'Publish Event'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
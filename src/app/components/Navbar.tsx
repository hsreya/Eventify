import { Link, useNavigate } from 'react-router';
import { Button } from './ui/button';
import { Calendar, User, LogOut, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';

export default function Navbar() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <nav className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link to="/" className="flex items-center gap-2">
            <Calendar className="h-6 w-6 text-primary" />
            <span className="text-xl font-bold">EventHub</span>
          </Link>

          <div className="flex items-center gap-4">
          {user ? (
    <>
            {/* --- ADDED THIS: Visible 'Create Event' button for Organizers on Desktop --- */}
            {user.user_metadata?.role === 'organizer' && (
              <Button 
                size="sm" 
                className="hidden md:flex" 
                onClick={() => navigate('/create-event')}
              >
                Create Event
              </Button>
            )}

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="gap-2">
                  <User className="h-4 w-4" />
                  {user.user_metadata?.name}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <div className="px-2 py-1.5 text-sm font-medium">
                  {user.user_metadata?.name}
                </div>
                <div className="px-2 py-1 text-xs text-muted-foreground">
                  {user.email}
                </div>
                <DropdownMenuSeparator />
                
                {user.user_metadata?.role === 'organizer' ? (
                  <>
                    <DropdownMenuItem onClick={() => navigate('/organizer')}>
                      <LayoutDashboard className="h-4 w-4 mr-2" />
                      Organizer Dashboard
                    </DropdownMenuItem>
                    {/* --- ADDED THIS: 'Create Event' option inside the menu for Mobile --- */}
                    <DropdownMenuItem 
                      className="md:hidden" 
                      onClick={() => navigate('/create-event')}
                    >
                      <Calendar className="h-4 w-4 mr-2" />
                      Create Event
                    </DropdownMenuItem>
                  </>
                ) : (
                  <DropdownMenuItem onClick={() => navigate('/dashboard')}>
                    <LayoutDashboard className="h-4 w-4 mr-2" />
                    My Bookings
                  </DropdownMenuItem>
                )}
                
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleSignOut}>
                  <LogOut className="h-4 w-4 mr-2" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        ) : (
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={() => navigate('/login')}>
              Login
            </Button>
            <Button size="sm" onClick={() => navigate('/signup')}>
              Sign Up
            </Button>
          </div>
        )}
      </div>
        </div>
      </div>
    </nav>
  );
}
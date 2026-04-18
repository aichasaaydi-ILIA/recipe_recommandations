// src/components/Navbar.jsx
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  AppBar, 
  Toolbar, 
  Typography, 
  Button, 
  IconButton, 
  Menu, 
  MenuItem, 
  Avatar,
  Box
} from '@mui/material';
import { 
  Menu as MenuIcon, 
  Restaurant, 
  Home,
  Favorite,
  Person,
  Logout
} from '@mui/icons-material';
import { authAPI } from '../services/api';

const Navbar = () => {
  const [anchorEl, setAnchorEl] = useState(null);
  const navigate = useNavigate();
  const isAuthenticated = authAPI.isAuthenticated();
  const userData = authAPI.getCurrentUser();

  const handleMenu = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    authAPI.logout();
    handleClose();
    navigate('/login');
  };

  const handleProfile = () => {
    handleClose();
    navigate('/profile');
  };

  const handleFavorites = () => {
    handleClose();
    navigate('/favorites');
  };

  return (
    <AppBar position="static" className="bg-gradient-to-r from-blue-600 to-purple-600">
      <Toolbar className="flex justify-between">
        {/* Logo et titre */}
        <div className="flex items-center">
          <IconButton
            size="large"
            edge="start"
            color="inherit"
            aria-label="menu"
            sx={{ mr: 2 }}
          >
            <Restaurant />
          </IconButton>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            <Link to="/" className="text-white no-underline hover:text-gray-200">
              Recipe Recommender
            </Link>
          </Typography>
        </div>

        {/* Navigation pour utilisateur connecté */}
        {isAuthenticated ? (
          <div className="flex items-center space-x-4">
            <Button 
              color="inherit" 
              startIcon={<Home />}
              component={Link}
              to="/"
            >
              Accueil
            </Button>
            
            <Button 
              color="inherit" 
              startIcon={<Favorite />}
              component={Link}
              to="/favorites"
            >
              Favoris
            </Button>

            {/* Menu utilisateur */}
            <IconButton
              onClick={handleMenu}
              color="inherit"
            >
              <Avatar sx={{ width: 32, height: 32, bgcolor: 'white' }}>
                <Person sx={{ color: '#4f46e5' }} />
              </Avatar>
            </IconButton>

            <Menu
              id="menu-appbar"
              anchorEl={anchorEl}
              anchorOrigin={{
                vertical: 'bottom',
                horizontal: 'right',
              }}
              keepMounted
              transformOrigin={{
                vertical: 'top',
                horizontal: 'right',
              }}
              open={Boolean(anchorEl)}
              onClose={handleClose}
            >
              <MenuItem onClick={handleProfile}>
                <Person sx={{ mr: 1 }} /> Mon Profil
              </MenuItem>
              <MenuItem onClick={handleFavorites}>
                <Favorite sx={{ mr: 1 }} /> Mes Favoris
              </MenuItem>
              <MenuItem onClick={handleLogout}>
                <Logout sx={{ mr: 1 }} /> Déconnexion
              </MenuItem>
            </Menu>
          </div>
        ) : (
          // Navigation pour visiteur
          <div className="flex space-x-2">
            <Button 
              color="inherit" 
              component={Link}
              to="/login"
            >
              Connexion
            </Button>
            <Button 
              variant="contained" 
              className="bg-white text-blue-600 hover:bg-gray-100"
              component={Link}
              to="/signup"
            >
              Inscription
            </Button>
          </div>
        )}
      </Toolbar>
    </AppBar>
  );
};

export default Navbar;
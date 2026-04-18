// src/App.jsx - Version mise à jour
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import './tailwind.css';

// Composants
import Navbar from './components/Navbar';

// Pages
import Home from './pages/Home';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Questionnaire from './pages/Questionnaire';
import RecipeDetail from './pages/RecipeDetail';
import Search from './pages/Search'; // AJOUTEZ
import Favorites from './pages/Favorites'; // AJOUTEZ
import Profile from './pages/Profile'; // AJOUTEZ

// Thème MUI
const theme = createTheme({
  palette: {
    primary: {
      main: '#4f46e5',
    },
    secondary: {
      main: '#7c3aed',
    },
  },
  typography: {
    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
  },
});

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Router>
        <div className="min-h-screen bg-gray-50">
          <Navbar />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/questionnaire" element={<Questionnaire />} />
            <Route path="/recipe/:id" element={<RecipeDetail />} />
            <Route path="/search" element={<Search />} /> {/* AJOUTEZ */}
            <Route path="/favorites" element={<Favorites />} /> {/* AJOUTEZ */}
            <Route path="/profile" element={<Profile />} /> {/* AJOUTEZ */}
            {/* Redirection par défaut */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </Router>
    </ThemeProvider>
  );
}

export default App;
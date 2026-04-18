// src/pages/Questionnaire.jsx
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Container, Alert, Button, CircularProgress, Box } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import Questionnaire from '../components/Questionnaire'; // Import du composant
import { authAPI } from '../services/api';
import Typography from '@mui/material/Typography';

const QuestionnairePage = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    checkAuthentication();
  }, []);

  const checkAuthentication = async () => {
    try {
      // Vérifier si l'utilisateur est connecté
      if (!authAPI.isAuthenticated()) {
        console.log('Non authentifié, redirection vers /login');
        navigate('/login');
        return;
      }

      // Vérifier si c'est bien la première connexion
      const userData = authAPI.getCurrentUser();
      console.log('Données utilisateur:', userData);
      
      if (userData.firstLogin === false) {
        console.log('Pas la première connexion, redirection vers /');
        navigate('/');
      }
    } catch (err) {
      console.error('Erreur de vérification:', err);
      setError('Erreur de vérification de l\'authentification');
    } finally {
      setLoading(false);
    }
  };

  const handleComplete = (preferences) => {
    console.log('Questionnaire complété avec préférences:', preferences);
    
    // Mettre à jour le localStorage pour indiquer que ce n'est plus la première connexion
    localStorage.setItem('first_login', 'false');
    
    // Rediriger vers la page d'accueil
    navigate('/', { 
      state: { 
        message: 'Vos préférences ont été enregistrées avec succès !',
        preferencesSaved: true
      } 
    });
  };

  const handleBack = () => {
    navigate(-1);
  };

  if (loading) {
    return (
      <Container className="flex flex-col justify-center items-center h-screen">
        <CircularProgress size={60} />
        <Typography variant="h6" className="mt-4 text-gray-600">
          Vérification de l'authentification...
        </Typography>
      </Container>
    );
  }

  if (error) {
    return (
      <Container className="py-16">
        <Alert severity="error" className="mb-6">
          {error}
        </Alert>
        <Box display="flex" gap={2} justifyContent="center">
          <Button
            variant="contained"
            onClick={() => navigate('/login')}
          >
            Se connecter
          </Button>
          <Button
            variant="outlined"
            onClick={() => navigate('/')}
          >
            Retour à l'accueil
          </Button>
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" className="py-8">
      <Button
        startIcon={<ArrowBackIcon />}
        onClick={handleBack}
        className="mb-6"
        variant="outlined"
        size="large"
      >
        Retour
      </Button>

      <Alert severity="info" className="mb-8">
        <Typography variant="body1" className="font-medium">
          Bienvenue dans votre expérience culinaire personnalisée !
        </Typography>
        <Typography variant="body2" className="mt-1">
          Nous allons vous poser 5 questions simples pour comprendre vos goûts et préférences.
          Ces informations nous permettront de vous suggérer les recettes les plus adaptées.
        </Typography>
      </Alert>

      {/* Utilisation du composant Questionnaire */}
      <Questionnaire onComplete={handleComplete} />
    </Container>
  );
};

export default QuestionnairePage;
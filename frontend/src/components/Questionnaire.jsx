// src/components/Questionnaire.jsx
import React, { useState } from 'react';
import {
  Stepper,
  Step,
  StepLabel,
  Button,
  Box,
  Paper,
  Chip,
  FormControl,
  FormLabel,
  FormGroup,
  Checkbox,
  FormControlLabel,
  Alert,
  CircularProgress,
  Grid
} from '@mui/material';
import {
  LocalDining,
  Restaurant,
  Tag,
  ShoppingCart,
  Block,
  CheckCircle,
  ArrowForward,
  ArrowBack
} from '@mui/icons-material';
import Typography from '@mui/material/Typography';

import { userAPI } from '../services/api';

const steps = ['Catégories', 'Cuisines', 'Tags', 'Ingrédients', 'Restrictions'];

// Données pour le questionnaire
const categories = [
  'Dessert', 'Main Course', 'Seafood', 'Vegetarian', 'Vegan',
  'Breakfast', 'Snack', 'Side Dish', 'Appetizer', 'Beverage'
];

const areas = [
  'French', 'Italian', 'Chinese', 'Japanese', 'Mexican',
  'Indian', 'Thai', 'Moroccan', 'American', 'Spanish'
];

const tags = [
  'Spicy', 'Sweet', 'Quick', 'Healthy', 'Comfort Food',
  'Easy', 'Party', 'Weeknight', 'Special Occasion', 'Kid Friendly'
];

const ingredients = [
  'Chicken', 'Beef', 'Fish', 'Pork', 'Vegetables',
  'Pasta', 'Rice', 'Cheese', 'Eggs', 'Chocolate'
];

const restrictions = [
  'Vegan', 'Vegetarian', 'Gluten-Free', 'Dairy-Free',
  'Nut-Free', 'Low-Carb', 'Keto', 'Paleo'
];

const Questionnaire = ({ onComplete, initialData = {} }) => {
  const [activeStep, setActiveStep] = useState(0);
  const [selectedCategories, setSelectedCategories] = useState(initialData.categories || []);
  const [selectedAreas, setSelectedAreas] = useState(initialData.areas || []);
  const [selectedTags, setSelectedTags] = useState(initialData.tags || []);
  const [selectedIngredients, setSelectedIngredients] = useState(initialData.ingredients || []);
  const [selectedRestrictions, setSelectedRestrictions] = useState(initialData.restrictions || []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const handleCategorySelect = (category) => {
    setSelectedCategories(prev =>
      prev.includes(category)
        ? prev.filter(c => c !== category)
        : [...prev, category].slice(0, 3)
    );
  };

  const handleAreaSelect = (area) => {
    setSelectedAreas(prev =>
      prev.includes(area)
        ? prev.filter(a => a !== area)
        : [...prev, area].slice(0, 3)
    );
  };

  const handleTagSelect = (tag) => {
    setSelectedTags(prev =>
      prev.includes(tag)
        ? prev.filter(t => t !== tag)
        : [...prev, tag].slice(0, 5)
    );
  };

  const handleIngredientSelect = (ingredient) => {
    setSelectedIngredients(prev =>
      prev.includes(ingredient)
        ? prev.filter(i => i !== ingredient)
        : [...prev, ingredient].slice(0, 5)
    );
  };

  const handleRestrictionSelect = (restriction) => {
    setSelectedRestrictions(prev =>
      prev.includes(restriction)
        ? prev.filter(r => r !== restriction)
        : [...prev, restriction]
    );
  };

  const handleNext = () => {
    if (activeStep === steps.length - 1) {
      handleSubmit();
    } else {
      setActiveStep(prevActiveStep => prevActiveStep + 1);
    }
  };

  const handleBack = () => {
    setActiveStep(prevActiveStep => prevActiveStep - 1);
  };

  const handleSubmit = async () => {
    setLoading(true);
    setError(null);
    setSuccess(false);

    const preferences = {
      categories: selectedCategories,
      areas: selectedAreas,
      tags: selectedTags,
      ingredients: selectedIngredients,
      restrictions: selectedRestrictions,
      liked_recipes: [],
      time_spent: {}
    };

    console.log('Envoi des préférences au backend:', preferences);

    try {
      const response = await userAPI.updatePreferences(preferences);
      console.log('Réponse du backend:', response);
      
      setSuccess(true);
      
      // Attendre un peu pour montrer le message de succès
      setTimeout(() => {
        if (onComplete && typeof onComplete === 'function') {
          onComplete(preferences);
        } else {
          console.warn('onComplete n\'est pas défini ou n\'est pas une fonction');
        }
      }, 1500);
      
    } catch (err) {
      console.error('Erreur détaillée:', err);
      const errorMessage = err.response?.data?.detail || 
                          err.message || 
                          'Erreur lors de la sauvegarde des préférences';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const isStepValid = () => {
    switch (activeStep) {
      case 0: return selectedCategories.length >= 1;
      case 1: return selectedAreas.length >= 1;
      case 2: return selectedTags.length >= 1;
      case 3: return selectedIngredients.length >= 1;
      case 4: return true; // Les restrictions sont optionnelles
      default: return false;
    }
  };

  const getStepContent = (step) => {
    switch (step) {
      case 0:
        return (
          <div className="step-content">
            <FormControl component="fieldset" fullWidth>
              <FormLabel component="legend" className="mb-4">
                <Box display="flex" alignItems="center">
                  <LocalDining className="mr-2" />
                  <Typography variant="h6" className="text-gray-800">
                    Quels types de plats préférez-vous ?
                  </Typography>
                </Box>
                <Typography variant="body2" color="textSecondary" className="mt-2">
                  Sélectionnez vos catégories favorites (1-3 recommandées)
                </Typography>
              </FormLabel>
              
              <Grid container spacing={2} className="mt-4">
                {categories.map((category) => (
                  <Grid item xs={6} sm={4} md={3} key={category}>
                    <Chip
                      label={category}
                      onClick={() => handleCategorySelect(category)}
                      color={selectedCategories.includes(category) ? "primary" : "default"}
                      variant={selectedCategories.includes(category) ? "filled" : "outlined"}
                      className="w-full h-12 text-sm"
                      icon={selectedCategories.includes(category) ? <CheckCircle fontSize="small" /> : undefined}
                    />
                  </Grid>
                ))}
              </Grid>
              
              <Box mt={3} className="bg-blue-50 p-3 rounded">
                <Typography variant="body2" className="text-blue-800">
                  <strong>Conseil :</strong> {selectedCategories.length} sur 3 catégories sélectionnées
                </Typography>
              </Box>
            </FormControl>
          </div>
        );

      case 1:
        return (
          <div className="step-content">
            <FormControl component="fieldset" fullWidth>
              <FormLabel component="legend" className="mb-4">
                <Box display="flex" alignItems="center">
                  <Restaurant className="mr-2" />
                  <Typography variant="h6" className="text-gray-800">
                    Quelles cuisines préférez-vous ?
                  </Typography>
                </Box>
                <Typography variant="body2" color="textSecondary" className="mt-2">
                  Choisissez les cuisines que vous appréciez le plus
                </Typography>
              </FormLabel>
              
              <Grid container spacing={2} className="mt-4">
                {areas.map((area) => (
                  <Grid item xs={6} sm={4} md={3} key={area}>
                    <Chip
                      label={area}
                      onClick={() => handleAreaSelect(area)}
                      color={selectedAreas.includes(area) ? "secondary" : "default"}
                      variant={selectedAreas.includes(area) ? "filled" : "outlined"}
                      className="w-full h-12 text-sm"
                      icon={selectedAreas.includes(area) ? <CheckCircle fontSize="small" /> : undefined}
                    />
                  </Grid>
                ))}
              </Grid>
              
              <Box mt={3} className="bg-green-50 p-3 rounded">
                <Typography variant="body2" className="text-green-800">
                  <strong>Sélection :</strong> {selectedAreas.length} cuisine(s) choisie(s)
                </Typography>
              </Box>
            </FormControl>
          </div>
        );

      case 2:
        return (
          <div className="step-content">
            <FormControl component="fieldset" fullWidth>
              <FormLabel component="legend" className="mb-4">
                <Box display="flex" alignItems="center">
                  <Tag className="mr-2" />
                  <Typography variant="h6" className="text-gray-800">
                    Quels tags vous intéressent ?
                  </Typography>
                </Box>
                <Typography variant="body2" color="textSecondary" className="mt-2">
                  Sélectionnez les caractéristiques qui vous correspondent
                </Typography>
              </FormLabel>
              
              <Grid container spacing={2} className="mt-4">
                {tags.map((tag) => (
                  <Grid item xs={6} sm={4} md={3} key={tag}>
                    <Chip
                      label={tag}
                      onClick={() => handleTagSelect(tag)}
                      color={selectedTags.includes(tag) ? "success" : "default"}
                      variant={selectedTags.includes(tag) ? "filled" : "outlined"}
                      className="w-full h-12 text-sm"
                      icon={selectedTags.includes(tag) ? <CheckCircle fontSize="small" /> : undefined}
                    />
                  </Grid>
                ))}
              </Grid>
              
              <Box mt={3} className="bg-yellow-50 p-3 rounded">
                <Typography variant="body2" className="text-yellow-800">
                  <strong>Note :</strong> Plus vous sélectionnez de tags, plus les recommandations seront précises
                </Typography>
              </Box>
            </FormControl>
          </div>
        );

      case 3:
        return (
          <div className="step-content">
            <FormControl component="fieldset" fullWidth>
              <FormLabel component="legend" className="mb-4">
                <Box display="flex" alignItems="center">
                  <ShoppingCart className="mr-2" />
                  <Typography variant="h6" className="text-gray-800">
                    Quels ingrédients aimez-vous ?
                  </Typography>
                </Box>
                <Typography variant="body2" color="textSecondary" className="mt-2">
                  Choisissez vos ingrédients préférés
                </Typography>
              </FormLabel>
              
              <Grid container spacing={2} className="mt-4">
                {ingredients.map((ingredient) => (
                  <Grid item xs={6} sm={4} md={3} key={ingredient}>
                    <Chip
                      label={ingredient}
                      onClick={() => handleIngredientSelect(ingredient)}
                      color={selectedIngredients.includes(ingredient) ? "warning" : "default"}
                      variant={selectedIngredients.includes(ingredient) ? "filled" : "outlined"}
                      className="w-full h-12 text-sm"
                      icon={selectedIngredients.includes(ingredient) ? <CheckCircle fontSize="small" /> : undefined}
                    />
                  </Grid>
                ))}
              </Grid>
              
              <Box mt={3} className="bg-purple-50 p-3 rounded">
                <Typography variant="body2" className="text-purple-800">
                  <strong>Info :</strong> Vos ingrédients préférés seront prioritaires dans les recettes suggérées
                </Typography>
              </Box>
            </FormControl>
          </div>
        );

      case 4:
        return (
          <div className="step-content">
            <FormControl component="fieldset" fullWidth>
              <FormLabel component="legend" className="mb-4">
                <Box display="flex" alignItems="center">
                  <Block className="mr-2" />
                  <Typography variant="h6" className="text-gray-800">
                    Avez-vous des restrictions alimentaires ?
                  </Typography>
                </Box>
                <Typography variant="body2" color="textSecondary" className="mt-2">
                  Ces informations nous aideront à filtrer les recettes inappropriées
                </Typography>
              </FormLabel>
              
              <FormGroup className="mt-4">
                <Grid container spacing={2}>
                  {restrictions.map((restriction) => (
                    <Grid item xs={12} sm={6} key={restriction}>
                      <Paper elevation={0} className="p-3 hover:bg-gray-50 transition-colors">
                        <FormControlLabel
                          control={
                            <Checkbox
                              checked={selectedRestrictions.includes(restriction)}
                              onChange={() => handleRestrictionSelect(restriction)}
                              color="primary"
                            />
                          }
                          label={
                            <Typography variant="body1" className="font-medium">
                              {restriction}
                            </Typography>
                          }
                        />
                      </Paper>
                    </Grid>
                  ))}
                </Grid>
              </FormGroup>
              
              <Box mt={3} className="bg-red-50 p-3 rounded">
                <Typography variant="body2" className="text-red-800">
                  <strong>Important :</strong> Les recettes contenant ces ingrédients seront exclues de vos recommandations
                </Typography>
              </Box>
            </FormControl>
          </div>
        );

      default:
        return <Typography>Étape inconnue</Typography>;
    }
  };

  const getStepIcon = (step) => {
    switch (step) {
      case 0: return <LocalDining />;
      case 1: return <Restaurant />;
      case 2: return <Tag />;
      case 3: return <ShoppingCart />;
      case 4: return <Block />;
      default: return null;
    }
  };

  const getSummary = () => {
    return (
      <Box mt={4} className="bg-gray-50 p-4 rounded-lg">
        <Typography variant="h6" gutterBottom className="text-gray-700">
          Récapitulatif de vos préférences
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6}>
            <Typography variant="body2" className="text-gray-600">
              <strong>Catégories :</strong> {selectedCategories.join(', ') || 'Aucune'}
            </Typography>
          </Grid>
          <Grid item xs={12} sm={6}>
            <Typography variant="body2" className="text-gray-600">
              <strong>Cuisines :</strong> {selectedAreas.join(', ') || 'Aucune'}
            </Typography>
          </Grid>
          <Grid item xs={12} sm={6}>
            <Typography variant="body2" className="text-gray-600">
              <strong>Tags :</strong> {selectedTags.join(', ') || 'Aucun'}
            </Typography>
          </Grid>
          <Grid item xs={12} sm={6}>
            <Typography variant="body2" className="text-gray-600">
              <strong>Ingrédients :</strong> {selectedIngredients.join(', ') || 'Aucun'}
            </Typography>
          </Grid>
          {selectedRestrictions.length > 0 && (
            <Grid item xs={12}>
              <Typography variant="body2" className="text-gray-600">
                <strong>Restrictions :</strong> {selectedRestrictions.join(', ')}
              </Typography>
            </Grid>
          )}
        </Grid>
      </Box>
    );
  };

  return (
    <Paper elevation={3} className="p-6 max-w-5xl mx-auto my-8">
      <Typography variant="h4" align="center" gutterBottom className="text-blue-600 font-bold">
        Personnalisez votre expérience culinaire
      </Typography>
      
      <Typography variant="body1" align="center" paragraph className="text-gray-600 mb-6">
        Répondez à ces 5 questions simples pour obtenir des recommandations de recettes adaptées à vos goûts
      </Typography>

      {/* Stepper */}
      <Stepper activeStep={activeStep} alternativeLabel className="mb-8">
        {steps.map((label, index) => (
          <Step key={label}>
            <StepLabel 
              icon={getStepIcon(index)}
              StepIconProps={{
                style: { fontSize: '1.5rem' }
              }}
            >
              <Typography variant="body2" className="font-medium">
                {label}
              </Typography>
            </StepLabel>
          </Step>
        ))}
      </Stepper>

      {/* Messages d'erreur/succès */}
      {error && (
        <Alert severity="error" className="mb-6" onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" className="mb-6" icon={<CheckCircle />}>
          <Typography variant="body1" className="font-medium">
            Préférences enregistrées avec succès !
          </Typography>
          <Typography variant="body2">
            Redirection en cours...
          </Typography>
        </Alert>
      )}

      {/* Contenu de l'étape */}
      <Box className="mb-8 min-h-64">
        {getStepContent(activeStep)}
      </Box>

      {/* Récapitulatif sur la dernière étape */}
      {activeStep === steps.length - 1 && !loading && !success && (
        getSummary()
      )}

      {/* Boutons de navigation */}
      <Box display="flex" justifyContent="space-between" className="mt-8">
        <Button
          disabled={activeStep === 0 || loading}
          onClick={handleBack}
          className="btn-secondary"
          startIcon={<ArrowBack />}
          size="large"
        >
          Retour
        </Button>

        <Button
          variant="contained"
          onClick={handleNext}
          disabled={(!isStepValid() && activeStep !== steps.length - 1) || loading}
          className="btn-primary"
          endIcon={activeStep === steps.length - 1 ? <CheckCircle /> : <ArrowForward />}
          size="large"
        >
          {loading ? (
            <>
              <CircularProgress size={24} color="inherit" className="mr-2" />
              Enregistrement...
            </>
          ) : activeStep === steps.length - 1 ? (
            'Terminer et enregistrer'
          ) : (
            'Suivant'
          )}
        </Button>
      </Box>

      {/* Progression */}
      <Box mt={4} className="text-center">
        <Typography variant="body2" color="textSecondary">
          <strong>Progression :</strong> Étape {activeStep + 1} sur {steps.length}
        </Typography>
        <Box mt={1} className="w-full bg-gray-200 rounded-full h-2.5">
          <Box 
            className="bg-blue-600 h-2.5 rounded-full transition-all duration-300"
            style={{ width: `${((activeStep + 1) / steps.length) * 100}%` }}
          />
        </Box>
        
        {activeStep === steps.length - 1 && !success && (
          <Alert severity="info" className="mt-4">
            <Typography variant="body2">
              <strong>Presque terminé !</strong> Cliquez sur "Terminer et enregistrer" pour sauvegarder vos préférences et commencer à recevoir des recommandations personnalisées.
            </Typography>
          </Alert>
        )}
      </Box>
    </Paper>
  );
};

export default Questionnaire;
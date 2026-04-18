// src/pages/Profile.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Grid,
  Paper,
  Typography,
  Box,
  Button,
  Alert,
  CircularProgress,
  Avatar,
  TextField,
  Divider,
  Chip,
  Tab,
  Tabs,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControlLabel,
  Switch
} from '@mui/material';
import {
  Person,
  Email,
  CalendarToday,
  Edit,
  Save,
  Cancel,
  Delete,
  Favorite,
  AccessTime,
  Restaurant,
  LocalDining,
  ShoppingCart,
  Block,
  History,
  Notifications,
  Security,
  Logout
} from '@mui/icons-material';
import { authAPI, userAPI } from '../services/api';
import Questionnaire from '../components/Questionnaire';

const Profile = () => {
  const navigate = useNavigate();
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState(0);
  const [editMode, setEditMode] = useState(false);
  const [editData, setEditData] = useState({});
  const [showQuestionnaire, setShowQuestionnaire] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState(false);
  const [recentActivity, setRecentActivity] = useState([]);
  const [settings, setSettings] = useState({
    emailNotifications: true,
    recipeAlerts: true,
    weeklyNewsletter: false,
    publicProfile: true
  });

  useEffect(() => {
    fetchProfile();
    fetchRecentActivity();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const profile = await userAPI.getProfile();
      setUserProfile(profile);
      setEditData({
        username: profile.username,
        email: profile.email
      });
      setError('');
    } catch (err) {
      console.error('Erreur lors du chargement du profil:', err);
      setError(err.response?.data?.detail || 'Impossible de charger votre profil');
    } finally {
      setLoading(false);
    }
  };

  const fetchRecentActivity = async () => {
    try {
      // En production, appelez une API pour récupérer l'activité réelle
      const activities = [
        { type: 'like', recipeId: '52772', recipeName: 'Teriyaki Chicken', date: '2024-01-15 14:30' },
        { type: 'view', recipeId: '52773', recipeName: 'Beef Wellington', date: '2024-01-14 10:15' },
        { type: 'like', recipeId: '52774', recipeName: 'Vegetable Curry', date: '2024-01-13 18:45' },
        { type: 'search', query: 'pasta', date: '2024-01-12 12:20' },
      ];
      setRecentActivity(activities);
    } catch (err) {
      console.error('Erreur lors du chargement de l\'activité:', err);
    }
  };

  const handleSaveProfile = async () => {
    if (!editData.username || !editData.email) {
      setError('Le nom d\'utilisateur et l\'email sont requis');
      return;
    }

    try {
      setUpdating(true);
      
      // Appel API pour mettre à jour le profil
      const updateData = {};
      if (editData.username !== userProfile.username) {
        updateData.username = editData.username;
      }
      if (editData.email !== userProfile.email) {
        updateData.email = editData.email;
      }

      if (Object.keys(updateData).length > 0) {
        await userAPI.updateProfile(updateData);
        
        // Rafraîchir les données du profil
        const updatedProfile = await userAPI.getProfile();
        setUserProfile(updatedProfile);
        
        setSuccess('Profil mis à jour avec succès');
        setEditMode(false);
        setTimeout(() => setSuccess(''), 3000);
      } else {
        setError('Aucune modification détectée');
      }
    } catch (err) {
      console.error('Erreur lors de la mise à jour:', err);
      setError(err.response?.data?.detail || 'Erreur lors de la mise à jour du profil');
    } finally {
      setUpdating(false);
    }
  };

  const handleUpdatePreferences = async (preferences) => {
    try {
      setUpdating(true);
      
      // Appel API pour mettre à jour les préférences
      await userAPI.updatePreferences(preferences);
      
      // Rafraîchir les données du profil
      const updatedProfile = await userAPI.getProfile();
      setUserProfile(updatedProfile);
      
      setShowQuestionnaire(false);
      setSuccess('Préférences mises à jour avec succès');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error('Erreur mise à jour préférences:', err);
      setError(err.response?.data?.detail || 'Erreur lors de la mise à jour des préférences');
    } finally {
      setUpdating(false);
    }
  };

  const handleLogout = () => {
    authAPI.logout();
    navigate('/login');
  };

  const handleDeleteAccount = async () => {
    try {
      setUpdating(true);
      
      // Appel API pour supprimer le compte
      await userAPI.deleteAccount();
      
      authAPI.logout();
      navigate('/');
      setDeleteDialog(false);
    } catch (err) {
      console.error('Erreur suppression compte:', err);
      setError(err.response?.data?.detail || 'Erreur lors de la suppression du compte');
      setUpdating(false);
    }
  };

  const handleSettingsChange = (setting, value) => {
    setSettings(prev => ({
      ...prev,
      [setting]: value
    }));
    
    // En production, appelez une API pour sauvegarder les paramètres
    // userAPI.updateSettings({ [setting]: value });
  };

  if (!authAPI.isAuthenticated()) {
    return (
      <Container className="py-16">
        <Paper elevation={3} className="p-12 text-center">
          <Person sx={{ fontSize: 80, color: 'primary.main', mb: 3 }} />
          <Typography variant="h4" gutterBottom>
            Connectez-vous pour accéder à votre profil
          </Typography>
          <Typography variant="body1" color="textSecondary" paragraph>
            Vous devez être connecté pour gérer votre profil et vos préférences
          </Typography>
          <Button
            variant="contained"
            href="/login"
            className="btn-primary"
            size="large"
          >
            Se connecter
          </Button>
        </Paper>
      </Container>
    );
  }

  if (loading && !userProfile) {
    return (
      <Container className="flex justify-center items-center h-64">
        <CircularProgress />
      </Container>
    );
  }

  if (!userProfile) {
    return (
      <Container>
        <Alert severity="error">
          Impossible de charger votre profil
        </Alert>
        <Button onClick={fetchProfile} className="mt-4">
          Réessayer
        </Button>
      </Container>
    );
  }

  const renderTabContent = () => {
    switch (activeTab) {
      case 0: // Informations personnelles
        return (
          <Paper elevation={2} className="p-6">
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={4}>
              <Typography variant="h5">
                Informations personnelles
              </Typography>
              {!editMode ? (
                <Button
                  startIcon={<Edit />}
                  onClick={() => setEditMode(true)}
                  variant="outlined"
                >
                  Modifier
                </Button>
              ) : (
                <Box display="flex" gap={1}>
                  <Button
                    startIcon={<Save />}
                    onClick={handleSaveProfile}
                    variant="contained"
                    className="btn-primary"
                    disabled={updating}
                  >
                    {updating ? <CircularProgress size={20} /> : 'Enregistrer'}
                  </Button>
                  <Button
                    startIcon={<Cancel />}
                    onClick={() => {
                      setEditMode(false);
                      setEditData({
                        username: userProfile.username,
                        email: userProfile.email
                      });
                      setError('');
                    }}
                    variant="outlined"
                    disabled={updating}
                  >
                    Annuler
                  </Button>
                </Box>
              )}
            </Box>

            <Grid container spacing={3}>
              <Grid item xs={12} md={4} className="text-center">
                <Avatar
                  sx={{ width: 120, height: 120, mx: 'auto', mb: 2 }}
                  src={`https://ui-avatars.com/api/?name=${userProfile.username}&background=4f46e5&color=fff`}
                >
                  {userProfile.username.charAt(0).toUpperCase()}
                </Avatar>
                {editMode && (
                  <Button fullWidth variant="outlined" disabled>
                    Changer la photo (bientôt disponible)
                  </Button>
                )}
              </Grid>

              <Grid item xs={12} md={8}>
                <Grid container spacing={3}>
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      label="Nom d'utilisateur"
                      value={editMode ? editData.username : userProfile.username}
                      onChange={(e) => setEditData({ ...editData, username: e.target.value })}
                      disabled={!editMode || updating}
                      InputProps={{
                        startAdornment: <Person color="action" sx={{ mr: 1 }} />
                      }}
                      error={editMode && !editData.username}
                      helperText={editMode && !editData.username ? "Le nom d'utilisateur est requis" : ""}
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      label="Email"
                      type="email"
                      value={editMode ? editData.email : userProfile.email}
                      onChange={(e) => setEditData({ ...editData, email: e.target.value })}
                      disabled={!editMode || updating}
                      InputProps={{
                        startAdornment: <Email color="action" sx={{ mr: 1 }} />
                      }}
                      error={editMode && !editData.email}
                      helperText={editMode && !editData.email ? "L'email est requis" : ""}
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      label="Date d'inscription"
                      value={new Date(userProfile.created_at).toLocaleDateString('fr-FR')}
                      disabled
                      InputProps={{
                        startAdornment: <CalendarToday color="action" sx={{ mr: 1 }} />
                      }}
                    />
                  </Grid>
                </Grid>
              </Grid>
            </Grid>
          </Paper>
        );

      case 1: // Préférences culinaires
        return (
          <Paper elevation={2} className="p-6">
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={4}>
              <Typography variant="h5">
                Préférences culinaires
              </Typography>
              <Button
                startIcon={<Edit />}
                onClick={() => setShowQuestionnaire(!showQuestionnaire)}
                variant="contained"
                className="btn-primary"
                disabled={updating}
              >
                {showQuestionnaire ? 'Annuler' : 'Modifier les préférences'}
              </Button>
            </Box>

            {!showQuestionnaire ? (
              <>
                {userProfile.preferences && (
                  <Grid container spacing={3}>
                    <Grid item xs={12} md={6}>
                      <Paper elevation={1} className="p-4">
                        <Typography variant="h6" gutterBottom className="flex items-center">
                          <LocalDining sx={{ mr: 1 }} />
                          Catégories préférées
                        </Typography>
                        <Box display="flex" flexWrap="wrap" gap={1}>
                          {userProfile.preferences.categories?.map((cat, idx) => (
                            <Chip key={idx} label={cat} color="primary" />
                          )) || <Typography color="textSecondary">Aucune catégorie sélectionnée</Typography>}
                        </Box>
                      </Paper>
                    </Grid>

                    <Grid item xs={12} md={6}>
                      <Paper elevation={1} className="p-4">
                        <Typography variant="h6" gutterBottom className="flex items-center">
                          <Restaurant sx={{ mr: 1 }} />
                          Cuisines préférées
                        </Typography>
                        <Box display="flex" flexWrap="wrap" gap={1}>
                          {userProfile.preferences.areas?.map((area, idx) => (
                            <Chip key={idx} label={area} color="secondary" />
                          )) || <Typography color="textSecondary">Aucune cuisine sélectionnée</Typography>}
                        </Box>
                      </Paper>
                    </Grid>

                    <Grid item xs={12} md={6}>
                      <Paper elevation={1} className="p-4">
                        <Typography variant="h6" gutterBottom className="flex items-center">
                          <ShoppingCart sx={{ mr: 1 }} />
                          Ingrédients préférés
                        </Typography>
                        <Box display="flex" flexWrap="wrap" gap={1}>
                          {userProfile.preferences.ingredients?.map((ing, idx) => (
                            <Chip key={idx} label={ing} variant="outlined" />
                          )) || <Typography color="textSecondary">Aucun ingrédient sélectionné</Typography>}
                        </Box>
                      </Paper>
                    </Grid>

                    <Grid item xs={12} md={6}>
                      <Paper elevation={1} className="p-4">
                        <Typography variant="h6" gutterBottom className="flex items-center">
                          <Block sx={{ mr: 1 }} />
                          Restrictions alimentaires
                        </Typography>
                        <Box display="flex" flexWrap="wrap" gap={1}>
                          {userProfile.preferences.restrictions?.map((res, idx) => (
                            <Chip key={idx} label={res} color="warning" />
                          )) || <Typography color="textSecondary">Aucune restriction</Typography>}
                        </Box>
                      </Paper>
                    </Grid>

                    <Grid item xs={12}>
                      <Paper elevation={1} className="p-4">
                        <Typography variant="h6" gutterBottom>
                          Statistiques
                        </Typography>
                        <Grid container spacing={2}>
                          <Grid item xs={6} sm={3}>
                            <Box textAlign="center">
                              <Favorite color="primary" sx={{ fontSize: 40, mb: 1 }} />
                              <Typography variant="h6">
                                {userProfile.preferences.liked_recipes?.length || 0}
                              </Typography>
                              <Typography variant="body2" color="textSecondary">
                                Favoris
                              </Typography>
                            </Box>
                          </Grid>
                          <Grid item xs={6} sm={3}>
                            <Box textAlign="center">
                              <AccessTime color="secondary" sx={{ fontSize: 40, mb: 1 }} />
                              <Typography variant="h6">
                                {Math.round(Object.values(userProfile.preferences.time_spent || {}).reduce((a, b) => a + b, 0) / 60)}min
                              </Typography>
                              <Typography variant="body2" color="textSecondary">
                                Temps passé
                              </Typography>
                            </Box>
                          </Grid>
                        </Grid>
                      </Paper>
                    </Grid>
                  </Grid>
                )}
              </>
            ) : (
              <Questionnaire 
                onComplete={handleUpdatePreferences}
                initialData={userProfile.preferences || {}}
              />
            )}
          </Paper>
        );

      case 2: // Activité récente
        return (
          <Paper elevation={2} className="p-6">
            <Typography variant="h5" gutterBottom>
              Activité récente
            </Typography>

            <List>
              {recentActivity.map((activity, index) => (
                <ListItem key={index} divider={index < recentActivity.length - 1}>
                  <ListItemIcon>
                    {activity.type === 'like' && <Favorite color="error" />}
                    {activity.type === 'view' && <AccessTime color="primary" />}
                    {activity.type === 'search' && <Restaurant color="secondary" />}
                  </ListItemIcon>
                  <ListItemText
                    primary={
                      activity.type === 'like' ? `Vous avez aimé "${activity.recipeName}"` :
                      activity.type === 'view' ? `Vous avez consulté "${activity.recipeName}"` :
                      `Vous avez recherché "${activity.query}"`
                    }
                    secondary={activity.date}
                  />
                  {(activity.type === 'like' || activity.type === 'view') && (
                    <Button size="small" href={`/recipe/${activity.recipeId}`}>
                      Voir
                    </Button>
                  )}
                </ListItem>
              ))}
            </List>

            {recentActivity.length === 0 && (
              <Alert severity="info">
                Aucune activité récente à afficher
              </Alert>
            )}
          </Paper>
        );

      case 3: // Paramètres
        return (
          <Paper elevation={2} className="p-6">
            <Typography variant="h5" gutterBottom>
              Paramètres
            </Typography>

            <Grid container spacing={3}>
              <Grid item xs={12}>
                <Paper elevation={1} className="p-4">
                  <Typography variant="h6" gutterBottom className="flex items-center">
                    <Notifications sx={{ mr: 1 }} />
                    Notifications
                  </Typography>
                  <FormControlLabel
                    control={
                      <Switch 
                        checked={settings.emailNotifications}
                        onChange={(e) => handleSettingsChange('emailNotifications', e.target.checked)}
                      />
                    }
                    label="Recevoir des notifications par email"
                  />
                  <FormControlLabel
                    control={
                      <Switch 
                        checked={settings.recipeAlerts}
                        onChange={(e) => handleSettingsChange('recipeAlerts', e.target.checked)}
                      />
                    }
                    label="Alertes pour nouvelles recettes"
                  />
                  <FormControlLabel
                    control={
                      <Switch 
                        checked={settings.weeklyNewsletter}
                        onChange={(e) => handleSettingsChange('weeklyNewsletter', e.target.checked)}
                      />
                    }
                    label="Newsletter hebdomadaire"
                  />
                </Paper>
              </Grid>

              <Grid item xs={12}>
                <Paper elevation={1} className="p-4">
                  <Typography variant="h6" gutterBottom className="flex items-center">
                    <Security sx={{ mr: 1 }} />
                    Confidentialité
                  </Typography>
                  <FormControlLabel
                    control={
                      <Switch 
                        checked={settings.publicProfile}
                        onChange={(e) => handleSettingsChange('publicProfile', e.target.checked)}
                      />
                    }
                    label="Profil public"
                  />
                  <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
                    Lorsque votre profil est public, d'autres utilisateurs peuvent voir vos recettes favorites
                  </Typography>
                </Paper>
              </Grid>

              <Grid item xs={12}>
                <Paper elevation={1} className="p-4">
                  <Typography variant="h6" gutterBottom color="error">
                    Zone de danger
                  </Typography>
                  <Button
                    variant="outlined"
                    color="error"
                    startIcon={<Delete />}
                    onClick={() => setDeleteDialog(true)}
                    disabled={updating}
                  >
                    Supprimer mon compte
                  </Button>
                  <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
                    Cette action est irréversible. Toutes vos données seront définitivement supprimées.
                  </Typography>
                </Paper>
              </Grid>
            </Grid>
          </Paper>
        );

      default:
        return null;
    }
  };

  return (
    <Container maxWidth="lg" className="py-8">
      {/* En-tête */}
      <Paper elevation={2} className="p-6 mb-8 bg-gradient-to-r from-blue-50 to-cyan-50">
        <Grid container spacing={3} alignItems="center">
          <Grid item xs={12} md={8}>
            <Typography variant="h3" gutterBottom className="text-gray-800 font-bold">
              <Person className="mr-3" />
              Mon profil
            </Typography>
            <Typography variant="body1" color="textSecondary">
              Gérez vos informations personnelles, préférences et paramètres
            </Typography>
          </Grid>
          <Grid item xs={12} md={4} className="text-right">
            <Button
              variant="outlined"
              color="error"
              startIcon={<Logout />}
              onClick={handleLogout}
            >
              Déconnexion
            </Button>
          </Grid>
        </Grid>
      </Paper>

      {error && (
        <Alert severity="error" className="mb-6" onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" className="mb-6" onClose={() => setSuccess('')}>
          {success}
        </Alert>
      )}

      {/* Onglets */}
      <Paper elevation={1} className="mb-6">
        <Tabs
          value={activeTab}
          onChange={(e, newValue) => setActiveTab(newValue)}
          variant="scrollable"
          scrollButtons="auto"
        >
          <Tab icon={<Person />} label="Profil" />
          <Tab icon={<Restaurant />} label="Préférences" />
          <Tab icon={<History />} label="Activité" />
          <Tab icon={<Security />} label="Paramètres" />
        </Tabs>
      </Paper>

      {/* Contenu des onglets */}
      {renderTabContent()}

      {/* Dialogue de confirmation de suppression */}
      <Dialog
        open={deleteDialog}
        onClose={() => setDeleteDialog(false)}
      >
        <DialogTitle>Supprimer le compte</DialogTitle>
        <DialogContent>
          <Alert severity="warning" className="mb-3">
            Attention! Cette action est irréversible.
          </Alert>
          <Typography>
            Êtes-vous sûr de vouloir supprimer votre compte ? Toutes vos données seront perdues :
          </Typography>
          <List dense>
            <ListItem>
              <ListItemText primary="• Votre profil utilisateur" />
            </ListItem>
            <ListItem>
              <ListItemText primary="• Vos recettes favorites" />
            </ListItem>
            <ListItem>
              <ListItemText primary="• Votre historique d'activité" />
            </ListItem>
            <ListItem>
              <ListItemText primary="• Vos préférences personnalisées" />
            </ListItem>
          </List>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialog(false)}>
            Annuler
          </Button>
          <Button
            onClick={handleDeleteAccount}
            color="error"
            variant="contained"
            disabled={updating}
          >
            {updating ? <CircularProgress size={20} /> : 'Supprimer définitivement'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default Profile;
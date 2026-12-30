import { BRAND } from '../brand';

export type TranslationKey = keyof typeof translations.en;

const translations = {
  en: {
    // Common
    'common.loading': 'Loading...',
    'common.search': 'Search',
    'common.save': 'Save',
    'common.cancel': 'Cancel',
    'common.delete': 'Delete',
    'common.edit': 'Edit',
    'common.add': 'Add',
    'common.close': 'Close',
    'common.confirm': 'Confirm',
    'common.back': 'Back',
    'common.next': 'Next',
    'common.previous': 'Previous',
    'common.all': 'All',
    'common.none': 'None',
    'common.yes': 'Yes',
    'common.no': 'No',
    'common.error': 'Error',
    'common.success': 'Success',
    'common.noData': 'No data available',
    'common.actions': 'Actions',
    'common.status': 'Status',

    // Auth
    'auth.login': 'Login',
    'auth.logout': 'Logout',
    'auth.email': 'Email',
    'auth.password': 'Password',
    'auth.forgotPassword': 'Forgot Password?',
    'auth.signIn': 'Sign In',
    'auth.signInTo': 'Sign in to your account',
    'auth.welcomeBack': 'Welcome back! Please sign in to continue.',

    // Navigation
    'nav.dashboard': 'Dashboard',
    'nav.students': 'Students',
    'nav.studentsAndReports': 'Students & Reports',
    'nav.teachers': 'Teachers',
    'nav.teachersAndTimetable': 'Teachers & Timetable',
    'nav.courses': 'Courses',
    'nav.myCourses': 'My Courses',
    'nav.coursesAndTimetable': 'My Courses & Timetable',
    'nav.reportCards': 'Report Cards',
    'nav.marks': 'Marks',
    'nav.timetable': 'Timetable',
    'nav.calendar': 'Calendar',
    'nav.timetableTeacher': 'Timetable & Teacher Attendance',
    'nav.myTimetable': 'My Timetable',
    'nav.attendanceAndTimesheet': 'Attendance & Timesheet',
    'nav.staffAttendance': 'Staff Attendance',
    'nav.attendanceQr': 'Attendance QR',
    'nav.myAttendance': 'My Attendance',
    'nav.myAttendanceAndLeave': 'My Attendance & Leave',
    'nav.myTimesheet': 'My Timesheet',
    'nav.timesheets': 'Timesheets',
    'nav.requestLeave': 'Request Leave',
    'nav.leaveRequests': 'Leave Requests',
    'nav.announcements': 'Announcements',
    'nav.discipline': 'Discipline',
    'nav.results': 'Results',
    'nav.attendance': 'Attendance',
    'nav.users': 'Users',
    'nav.levelsTrades': 'Levels & Trades',
    'nav.transactions': 'Transactions',
    'nav.payments': 'Payments',
    'nav.myChildren': 'My Children',
    'nav.schoolContact': 'School Contact',
    'nav.menu': 'Menu',

    // Section labels
    'section.administration': 'Administration',
    'section.teaching': 'Teaching',
    'section.learning': 'Learning',
    'section.parent': 'Parent',
    'section.deanOfStudies': 'Dean of Studies',
    'section.deanOfDiscipline': 'Dean of Discipline',
    'section.finance': 'Finance',
    'section.general': 'General',

    // Dashboard
    'dashboard.welcome': 'Welcome',
    'dashboard.students': 'Students',
    'dashboard.teachers': 'Teachers',
    'dashboard.courses': 'Courses',
    'dashboard.competencyRate': 'Competency Rate',
    'dashboard.topPerformers': 'Top Performers',
    'dashboard.recentAnnouncements': 'Recent Announcements',
    'dashboard.overview': 'Overview',

    // Students
    'students.title': 'Students',
    'students.searchPlaceholder': 'Search students by name...',
    'students.allClasses': 'All Classes',
    'students.promote': 'Promote',
    'students.undoPromotion': 'Undo Promotion',
    'students.promoted': 'PROMOTED',
    'students.notPromoted': 'NOT PROMOTED',
    'students.inProgress': 'IN PROGRESS',
    'students.addStudent': 'Add Student',
    'students.level': 'Level',
    'students.trade': 'Trade',
    'students.gender': 'Gender',
    'students.phone': 'Phone',
    'students.address': 'Address',
    'students.dateOfBirth': 'Date of Birth',

    // Report Cards
    'reportCards.title': 'Report Cards',
    'reportCards.subtitle': 'View promoted student academic reports',
    'reportCards.student': 'Student',
    'reportCards.course': 'Course',
    'reportCards.term': 'Term',
    'reportCards.average': 'Average',
    'reportCards.reportCard': 'Report Card',
    'reportCards.noMarks': 'No marks recorded yet',
    'reportCards.loadingReport': 'Loading report card...',
    'reportCards.loadingStudents': 'Loading report cards...',
    'reportCards.failedToLoad': 'Failed to load students',
    'reportCards.failedToLoadReport': 'Failed to load report card',
    'reportCards.noStudents': 'No students found',
    'reportCards.showPromoted': 'Show Promoted Only',
    'reportCards.showAll': 'Show All',
    'reportCards.assignment': 'A',
    'reportCards.exam': 'E',
    'reportCards.total': 'Total',

    // Competency
    'competency.competent': 'COMPETENT',
    'competency.good': 'GOOD',
    'competency.notYetCompetent': 'NOT YET COMPETENT',
    'competency.pending': 'PENDING',

    // Teachers
    'teachers.title': 'Teachers',
    'teachers.searchPlaceholder': 'Search teachers...',

    // Timetable
    'timetable.title': 'Timetable',
    'timetable.monday': 'Monday',
    'timetable.tuesday': 'Tuesday',
    'timetable.wednesday': 'Wednesday',
    'timetable.thursday': 'Thursday',
    'timetable.friday': 'Friday',
    'timetable.saturday': 'Saturday',

    // Announcements
    'announcements.title': 'Announcements',
    'announcements.newAnnouncement': 'New Announcement',
    'announcements.noAnnouncements': 'No announcements yet',

    // Discipline
    'discipline.title': 'Discipline',
    'discipline.incident': 'Incident',
    'discipline.severity': 'Severity',
    'discipline.action': 'Action',

    // Attendance
    'attendance.title': 'Attendance',
    'attendance.present': 'Present',
    'attendance.absent': 'Absent',
    'attendance.late': 'Late',
    'attendance.leave': 'Leave',

    // Results
    'results.title': 'Results',
    'results.noResults': 'No results available',

    // Transactions
    'transactions.title': 'Transactions',
    'transactions.income': 'Income',
    'transactions.expense': 'Expense',

    // Payments
    'payments.title': 'Payments',
    'payments.schoolFee': 'School Fee',
    'payments.lunch': 'Lunch',

    // Parent
    'parent.children': 'Children',
    'parent.schoolContacts': 'School Contacts',

    // Settings
    'settings.language': 'Language',
    'settings.english': 'English',
    'settings.french': 'French',

    // AI Assistant
    'agent.title': BRAND.assistant,
    'agent.subtitle': `Your ${BRAND.name} AI assistant`,
    'agent.greeting': `Hi! I'm ${BRAND.assistant}, your ${BRAND.name} assistant. Ask me about your courses, grades, attendance, announcements, or anything else in the portal.`,
    'agent.placeholder': 'Ask me anything...',
    'agent.send': 'Send',
    'agent.thinking': 'Thinking...',
    'agent.error': 'Something went wrong. Please try again.',
  },
  fr: {
    // Common
    'common.loading': 'Chargement...',
    'common.search': 'Rechercher',
    'common.save': 'Enregistrer',
    'common.cancel': 'Annuler',
    'common.delete': 'Supprimer',
    'common.edit': 'Modifier',
    'common.add': 'Ajouter',
    'common.close': 'Fermer',
    'common.confirm': 'Confirmer',
    'common.back': 'Retour',
    'common.next': 'Suivant',
    'common.previous': 'Precedent',
    'common.all': 'Tous',
    'common.none': 'Aucun',
    'common.yes': 'Oui',
    'common.no': 'Non',
    'common.error': 'Erreur',
    'common.success': 'Succes',
    'common.noData': 'Aucune donnee disponible',
    'common.actions': 'Actions',
    'common.status': 'Statut',

    // Auth
    'auth.login': 'Connexion',
    'auth.logout': 'Deconnexion',
    'auth.email': 'Email',
    'auth.password': 'Mot de passe',
    'auth.forgotPassword': 'Mot de passe oublie?',
    'auth.signIn': 'Se connecter',
    'auth.signInTo': 'Connectez-vous a votre compte',
    'auth.welcomeBack': 'Bienvenue! Veuillez vous connecter pour continuer.',

    // Navigation
    'nav.dashboard': 'Tableau de bord',
    'nav.students': 'Etudiants',
    'nav.studentsAndReports': 'Etudiants & Bulletins',
    'nav.teachers': 'Enseignants',
    'nav.teachersAndTimetable': 'Enseignants & Emploi du temps',
    'nav.courses': 'Cours',
    'nav.myCourses': 'Mes cours',
    'nav.coursesAndTimetable': 'Mes cours & Emploi du temps',
    'nav.reportCards': 'Bulletins',
    'nav.marks': 'Notes',
    'nav.timetable': 'Emploi du temps',
    'nav.calendar': 'Calendrier',
    'nav.timetableTeacher': 'Emploi du temps & Presence',
    'nav.myTimetable': 'Mon emploi du temps',
    'nav.attendanceAndTimesheet': 'Presence & Feuille de temps',
    'nav.staffAttendance': 'Presence du personnel',
    'nav.attendanceQr': 'Code QR de presence',
    'nav.myAttendance': 'Ma presence',
    'nav.myAttendanceAndLeave': 'Ma presence & Conge',
    'nav.myTimesheet': 'Ma feuille de temps',
    'nav.timesheets': 'Feuilles de temps',
    'nav.requestLeave': 'Demander un conge',
    'nav.leaveRequests': 'Demandes de conge',
    'nav.announcements': 'Annonces',
    'nav.discipline': 'Discipline',
    'nav.results': 'Resultats',
    'nav.attendance': 'Presence',
    'nav.users': 'Utilisateurs',
    'nav.levelsTrades': 'Niveaux & Metiers',
    'nav.transactions': 'Transactions',
    'nav.payments': 'Paiements',
    'nav.myChildren': 'Mes enfants',
    'nav.schoolContact': 'Contact ecole',
    'nav.menu': 'Menu',

    // Section labels
    'section.administration': 'Administration',
    'section.teaching': 'Enseignement',
    'section.learning': 'Apprentissage',
    'section.parent': 'Parent',
    'section.deanOfStudies': 'Doyen des etudes',
    'section.deanOfDiscipline': 'Doyen de la discipline',
    'section.finance': 'Finance',
    'section.general': 'General',

    // Dashboard
    'dashboard.welcome': 'Bienvenue',
    'dashboard.students': 'Etudiants',
    'dashboard.teachers': 'Enseignants',
    'dashboard.courses': 'Cours',
    'dashboard.competencyRate': "Taux de competences",
    'dashboard.topPerformers': 'Meilleurs eleves',
    'dashboard.recentAnnouncements': 'Annonces recentes',
    'dashboard.overview': 'Apercu',

    // Students
    'students.title': 'Etudiants',
    'students.searchPlaceholder': 'Rechercher un etudiant par nom...',
    'students.allClasses': 'Toutes les classes',
    'students.promote': 'Promouvoir',
    'students.undoPromotion': 'Annuler la promotion',
    'students.promoted': 'PROMU',
    'students.notPromoted': 'NON PROMU',
    'students.inProgress': 'EN COURS',
    'students.addStudent': 'Ajouter un etudiant',
    'students.level': 'Niveau',
    'students.trade': 'Metier',
    'students.gender': 'Genre',
    'students.phone': 'Telephone',
    'students.address': 'Adresse',
    'students.dateOfBirth': 'Date de naissance',

    // Report Cards
    'reportCards.title': 'Bulletins',
    'reportCards.subtitle': "Voir les rapports academiques des etudiants promus",
    'reportCards.student': 'Etudiant',
    'reportCards.course': 'Cours',
    'reportCards.term': 'Trimestre',
    'reportCards.average': 'Moyenne',
    'reportCards.reportCard': 'Bulletin',
    'reportCards.noMarks': 'Aucune note enregistree',
    'reportCards.loadingReport': 'Chargement du bulletin...',
    'reportCards.loadingStudents': 'Chargement des bulletins...',
    'reportCards.failedToLoad': 'Echec du chargement des etudiants',
    'reportCards.failedToLoadReport': 'Echec du chargement du bulletin',
    'reportCards.noStudents': 'Aucun etudiant trouve',
    'reportCards.showPromoted': 'Afficher les promus uniquement',
    'reportCards.showAll': 'Afficher tout',
    'reportCards.assignment': 'T',
    'reportCards.exam': 'E',
    'reportCards.total': 'Total',

    // Competency
    'competency.competent': 'COMPETENT',
    'competency.good': 'BIEN',
    'competency.notYetCompetent': 'PAS ENCORE COMPETENT',
    'competency.pending': 'EN ATTENTE',

    // Teachers
    'teachers.title': 'Enseignants',
    'teachers.searchPlaceholder': 'Rechercher un enseignant...',

    // Timetable
    'timetable.title': 'Emploi du temps',
    'timetable.monday': 'Lundi',
    'timetable.tuesday': 'Mardi',
    'timetable.wednesday': 'Mercredi',
    'timetable.thursday': 'Jeudi',
    'timetable.friday': 'Vendredi',
    'timetable.saturday': 'Samedi',

    // Announcements
    'announcements.title': 'Annonces',
    'announcements.newAnnouncement': 'Nouvelle annonce',
    'announcements.noAnnouncements': 'Aucune annonce pour le moment',

    // Discipline
    'discipline.title': 'Discipline',
    'discipline.incident': 'Incident',
    'discipline.severity': 'Gravite',
    'discipline.action': 'Action',

    // Attendance
    'attendance.title': 'Presence',
    'attendance.present': 'Present',
    'attendance.absent': 'Absent',
    'attendance.late': 'En retard',
    'attendance.leave': 'Conge',

    // Results
    'results.title': 'Resultats',
    'results.noResults': 'Aucun resultat disponible',

    // Transactions
    'transactions.title': 'Transactions',
    'transactions.income': 'Revenu',
    'transactions.expense': 'Depense',

    // Payments
    'payments.title': 'Paiements',
    'payments.schoolFee': 'Frais de scolarite',
    'payments.lunch': 'Dejeuner',

    // Parent
    'parent.children': 'Enfants',
    'parent.schoolContacts': 'Contacts ecole',

    // Settings
    'settings.language': 'Langue',
    'settings.english': 'Anglais',
    'settings.french': 'Francais',

    // AI Assistant
    'agent.title': BRAND.assistant,
    'agent.subtitle': `Votre assistant IA ${BRAND.name}`,
    'agent.greeting': `Bonjour ! Je suis ${BRAND.assistant}, votre assistant ${BRAND.name}. Interrogez-moi sur vos cours, notes, presences, annonces ou tout autre chose du portail.`,
    'agent.placeholder': 'Posez une question...',
    'agent.send': 'Envoyer',
    'agent.thinking': 'Réflexion en cours...',
    'agent.error': "Une erreur est survenue. Veuillez réessayer.",
  },
} as const;

export default translations;

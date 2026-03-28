// ===== Appwrite Configuration =====

const APPWRITE_PROJECT_ID = 'DndCalendarManage';
const APPWRITE_ENDPOINT = 'https://fra.cloud.appwrite.io/v1';

// We will fill these later after creating the database/collections via the setup script
let APPWRITE_DB_ID = 'dnd_db'; 
let APPWRITE_COLLECTION_CAMPAIGNS = 'campaigns';
let APPWRITE_COLLECTION_PROFILES = 'profiles';
let APPWRITE_COLLECTION_AVAILABILITIES = 'availabilities';
let APPWRITE_BUCKET_AVATARS = 'avatars';
let APPWRITE_BUCKET_CAMPAIGN_IMAGES = 'campaign_images';

const client = new Appwrite.Client()
    .setEndpoint(APPWRITE_ENDPOINT)
    .setProject(APPWRITE_PROJECT_ID);

const account = new Appwrite.Account(client);
const databases = new Appwrite.Databases(client);
const storage = new Appwrite.Storage(client);
const Query = Appwrite.Query;
const ID = Appwrite.ID;

// EmailJS Configuration (To be filled by the user)
const EMAILJS_PUBLIC_KEY = 'YOUR_EMAILJS_PUBLIC_KEY';
const EMAILJS_SERVICE_ID = 'YOUR_EMAILJS_SERVICE_ID';
const EMAILJS_TEMPLATE_ID = 'YOUR_EMAILJS_TEMPLATE_ID';

try {
  if (typeof emailjs !== 'undefined') {
    emailjs.init(EMAILJS_PUBLIC_KEY);
  }
} catch (e) {
  console.warn("EmailJS init failed", e);
}

// Global session state
var activeCampaign = null; 
var MONTH_NAMES = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
var DAYS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];

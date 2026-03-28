/**
 * ============================================================
 * Script de setup automatique — Appwrite Cloud
 * ============================================================
 * 
 * Ce script crée automatiquement :
 *  - 1 base de données "dnd_db"
 *  - 3 collections (campaigns, profiles, availabilities)
 *  - Tous les attributs et index nécessaires
 *  - 2 buckets de stockage (avatars, campaign_images)
 * 
 * AVANT DE LANCER :
 * 1. Va dans la console Appwrite → Settings → API Keys
 * 2. Crée une clé API avec TOUS les scopes (ou au minimum databases.* et storage.*)
 * 3. Colle la clé ci-dessous dans APPWRITE_API_KEY
 * 4. Lance : cd setup && npm install && node init-appwrite.mjs
 * ============================================================
 */

import * as sdk from 'node-appwrite';

// ═══════════════════════════════════════════════
// ◆  CONFIGURATION — À REMPLIR
// ═══════════════════════════════════════════════
const APPWRITE_ENDPOINT = 'https://fra.cloud.appwrite.io/v1';
const APPWRITE_PROJECT_ID = '69c7bc8e003e59013708';
const APPWRITE_API_KEY = 'standard_a3eb6b1116f054edb1cab0b59c58810430127bd28b5aa0590328e514a5e21f81e19430dd13876052021dc663d7859571bfb1a3fad17cc3d560a80bf28f67910aed21e07281cfa3942e29637a3134dc5e49a8280b2568202880328ff2a8ca42dfb990d0dd32c3ae0e482630d6a072208d94791d95ef593ff7ca0649d3d33b05e5';  // ← REMPLACE CETTE LIGNE
// ═══════════════════════════════════════════════

const DB_ID = 'dnd_db';
const COL_CAMPAIGNS = 'campaigns';
const COL_PROFILES = 'profiles';
const COL_AVAILS = 'availabilities';
const BUCKET_AVATARS = 'avatars';
const BUCKET_CAMPAIGN_IMAGES = 'campaign_images';

const client = new sdk.Client()
    .setEndpoint(APPWRITE_ENDPOINT)
    .setProject(APPWRITE_PROJECT_ID)
    .setKey(APPWRITE_API_KEY);

const databases = new sdk.Databases(client);
const storageService = new sdk.Storage(client);

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function run() {
    console.log('🎲 DnD Calendar Manager — Setup Appwrite\n');

    // if (APPWRITE_API_KEY === 'standard_a3eb6b1116f054edb1cab0b59c58810430127bd28b5aa0590328e514a5e21f81e19430dd13876052021dc663d7859571bfb1a3fad17cc3d560a80bf28f67910aed21e07281cfa3942e29637a3134dc5e49a8280b2568202880328ff2a8ca42dfb990d0dd32c3ae0e482630d6a072208d94791d95ef593ff7ca0649d3d33b05e5') {
    //     console.error('❌ Tu dois d\'abord coller ta clé API Appwrite dans ce fichier !');
    //     console.error('   → Console Appwrite → Settings → API Keys → Create API Key');
    //     process.exit(1);
    // }

    // ── 1. Database ──────────────────────────────
    console.log('📦 Création de la base de données...');
    try {
        await databases.create(DB_ID, 'DnD Calendar Manager');
        console.log('   ✅ Base de données créée');
    } catch (e) {
        if (e.code === 409) console.log('   ⏭️  Base de données existe déjà');
        else throw e;
    }

    // ── 2. Collection: campaigns ─────────────────
    console.log('\n📋 Collection "campaigns"...');
    try {
        await databases.createCollection(DB_ID, COL_CAMPAIGNS, 'Campaigns', [
            sdk.Permission.read(sdk.Role.users()),
            sdk.Permission.create(sdk.Role.users()),
            sdk.Permission.update(sdk.Role.users()),
            sdk.Permission.delete(sdk.Role.users()),
        ]);
        console.log('   ✅ Collection créée');
    } catch (e) {
        if (e.code === 409) console.log('   ⏭️  Collection existe déjà');
        else throw e;
    }

    const campaignAttrs = [
        () => databases.createStringAttribute(DB_ID, COL_CAMPAIGNS, 'name', 255, true),
        () => databases.createIntegerAttribute(DB_ID, COL_CAMPAIGNS, 'month', true, 0, 11),
        () => databases.createIntegerAttribute(DB_ID, COL_CAMPAIGNS, 'year', true),
        () => databases.createIntegerAttribute(DB_ID, COL_CAMPAIGNS, 'max_players', false, 1, 20, 5),
        () => databases.createStringAttribute(DB_ID, COL_CAMPAIGNS, 'status', 50, true, 'proposée'),
        () => databases.createStringAttribute(DB_ID, COL_CAMPAIGNS, 'lieu', 500, false),
        () => databases.createStringAttribute(DB_ID, COL_CAMPAIGNS, 'photo_url', 2000, false),
        () => databases.createStringAttribute(DB_ID, COL_CAMPAIGNS, 'confirmed_date', 255, false),
    ];

    for (const fn of campaignAttrs) {
        try { await fn(); await sleep(1500); } catch (e) {
            if (e.code === 409) { /* already exists */ } else console.warn('   ⚠️', e.message);
        }
    }

    // Array attributes for campaigns
    const campaignArrayAttrs = [
        () => databases.createIntegerAttribute(DB_ID, COL_CAMPAIGNS, 'proposed_dates', true, undefined, undefined, undefined, true),
        () => databases.createStringAttribute(DB_ID, COL_CAMPAIGNS, 'items_to_bring', 255, false, undefined, true),
        () => databases.createStringAttribute(DB_ID, COL_CAMPAIGNS, 'confirmed_players', 255, false, undefined, true),
    ];

    for (const fn of campaignArrayAttrs) {
        try { await fn(); await sleep(1500); } catch (e) {
            if (e.code === 409) { /* already exists */ } else console.warn('   ⚠️', e.message);
        }
    }

    // Index on status
    try {
        await sleep(2000);
        await databases.createIndex(DB_ID, COL_CAMPAIGNS, 'idx_status', 'key', ['status']);
        console.log('   ✅ Index status créé');
    } catch (e) {
        if (e.code === 409) console.log('   ⏭️  Index existe déjà');
        else console.warn('   ⚠️', e.message);
    }

    console.log('   ✅ Attributs campaigns OK');

    // ── 3. Collection: profiles ──────────────────
    console.log('\n👤 Collection "profiles"...');
    try {
        await databases.createCollection(DB_ID, COL_PROFILES, 'Profiles', [
            sdk.Permission.read(sdk.Role.users()),
            sdk.Permission.create(sdk.Role.users()),
            sdk.Permission.update(sdk.Role.users()),
            sdk.Permission.delete(sdk.Role.users()),
        ]);
        console.log('   ✅ Collection créée');
    } catch (e) {
        if (e.code === 409) console.log('   ⏭️  Collection existe déjà');
        else throw e;
    }

    const profileAttrs = [
        () => databases.createStringAttribute(DB_ID, COL_PROFILES, 'user_id', 255, true),
        () => databases.createStringAttribute(DB_ID, COL_PROFILES, 'pseudo', 255, true),
        () => databases.createStringAttribute(DB_ID, COL_PROFILES, 'role', 50, true),
        () => databases.createStringAttribute(DB_ID, COL_PROFILES, 'email', 255, true),
        () => databases.createStringAttribute(DB_ID, COL_PROFILES, 'avatar_url', 2000, false),
    ];

    for (const fn of profileAttrs) {
        try { await fn(); await sleep(1500); } catch (e) {
            if (e.code === 409) { /* already exists */ } else console.warn('   ⚠️', e.message);
        }
    }

    try {
        await sleep(2000);
        await databases.createIndex(DB_ID, COL_PROFILES, 'idx_user_id', 'key', ['user_id']);
        console.log('   ✅ Index user_id créé');
    } catch (e) {
        if (e.code === 409) console.log('   ⏭️  Index existe déjà');
        else console.warn('   ⚠️', e.message);
    }

    console.log('   ✅ Attributs profiles OK');

    // ── 4. Collection: availabilities ────────────
    console.log('\n📅 Collection "availabilities"...');
    try {
        await databases.createCollection(DB_ID, COL_AVAILS, 'Availabilities', [
            sdk.Permission.read(sdk.Role.users()),
            sdk.Permission.create(sdk.Role.users()),
            sdk.Permission.update(sdk.Role.users()),
            sdk.Permission.delete(sdk.Role.users()),
        ]);
        console.log('   ✅ Collection créée');
    } catch (e) {
        if (e.code === 409) console.log('   ⏭️  Collection existe déjà');
        else throw e;
    }

    const availAttrs = [
        () => databases.createStringAttribute(DB_ID, COL_AVAILS, 'campaign_id', 255, true),
        () => databases.createStringAttribute(DB_ID, COL_AVAILS, 'user_id', 255, true),
        () => databases.createStringAttribute(DB_ID, COL_AVAILS, 'date_key', 50, true),
        () => databases.createBooleanAttribute(DB_ID, COL_AVAILS, 'slots', true, undefined, true),
    ];

    for (const fn of availAttrs) {
        try { await fn(); await sleep(1500); } catch (e) {
            if (e.code === 409) { /* already exists */ } else console.warn('   ⚠️', e.message);
        }
    }

    // Indexes for upsert queries
    try {
        await sleep(2000);
        await databases.createIndex(DB_ID, COL_AVAILS, 'idx_campaign_id', 'key', ['campaign_id']);
        await sleep(1500);
        await databases.createIndex(DB_ID, COL_AVAILS, 'idx_user_id', 'key', ['user_id']);
        await sleep(1500);
        await databases.createIndex(DB_ID, COL_AVAILS, 'idx_campaign_user_date', 'key', ['campaign_id', 'user_id', 'date_key']);
        console.log('   ✅ Index créés');
    } catch (e) {
        if (e.code === 409) console.log('   ⏭️  Index existent déjà');
        else console.warn('   ⚠️', e.message);
    }

    console.log('   ✅ Attributs availabilities OK');

    // ── 5. Storage Buckets ───────────────────────
    console.log('\n🗄️  Buckets de stockage...');
    try {
        await storageService.createBucket(BUCKET_AVATARS, 'Avatars', [
            sdk.Permission.read(sdk.Role.any()),
            sdk.Permission.create(sdk.Role.users()),
            sdk.Permission.update(sdk.Role.users()),
            sdk.Permission.delete(sdk.Role.users()),
        ]);
        console.log('   ✅ Bucket "avatars" créé');
    } catch (e) {
        if (e.code === 409) console.log('   ⏭️  Bucket avatars existe déjà');
        else console.warn('   ⚠️', e.message);
    }

    try {
        await storageService.createBucket(BUCKET_CAMPAIGN_IMAGES, 'Campaign Images', [
            sdk.Permission.read(sdk.Role.any()),
            sdk.Permission.create(sdk.Role.users()),
            sdk.Permission.update(sdk.Role.users()),
            sdk.Permission.delete(sdk.Role.users()),
        ]);
        console.log('   ✅ Bucket "campaign_images" créé');
    } catch (e) {
        if (e.code === 409) console.log('   ⏭️  Bucket campaign_images existe déjà');
        else console.warn('   ⚠️', e.message);
    }

    // ── 6. Auth ──────────────────────────────────
    console.log('\n🔐 Auth: Vérifie que "Email/Password" est activé dans la console Appwrite');
    console.log('   → Console → Auth → Settings → Email/Password → ACTIVER');

    // ── Done ─────────────────────────────────────
    console.log('\n═══════════════════════════════════════════════');
    console.log('🎉 Setup terminé ! Ton backend Appwrite est prêt.');
    console.log('═══════════════════════════════════════════════');
    console.log('\nProchaines étapes :');
    console.log('  1. Active Email/Password dans Auth si ce n\'est pas fait');
    console.log('  2. Configure EmailJS (voir README.md)');
    console.log('  3. Ouvre index.html et teste l\'inscription !');
}

run().catch(err => {
    console.error('\n❌ Erreur fatale :', err.message);
    process.exit(1);
});

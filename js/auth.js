// ===== Authentication Module (Appwrite) =====

let currentUser = null;

// Check if user is logged in
async function isAuthenticated() {
    try {
        const user = await account.get();
        return !!user;
    } catch (e) {
        return false;
    }
}

// Sign in
async function signIn(email, password, role) {
    try {
        // Create session
        await account.createEmailPasswordSession(email, password);
        
        // Get user info
        const user = await account.get();

        // Fetch profile to get role and pseudo
        const response = await databases.listDocuments(
            APPWRITE_DB_ID,
            APPWRITE_COLLECTION_PROFILES,
            [Query.equal('user_id', user.$id)]
        );

        let profile = null;
        if (response.documents.length > 0) {
            profile = response.documents[0];
        }

        currentUser = { 
            id: user.$id,
            ...user, 
            ...profile, 
            email: user.email || profile?.email, 
            role: role || profile?.role 
        };
        localStorage.setItem('dnd_user', JSON.stringify(currentUser));
        return { success: true, user: currentUser };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

// Sign up
async function signUp(email, password, pseudo, role) {
    try {
        // Create account
        const user = await account.create(ID.unique(), email, password, pseudo);
        
        // Login immediately
        await account.createEmailPasswordSession(email, password);

        // Create profile in database
        await databases.createDocument(
            APPWRITE_DB_ID,
            APPWRITE_COLLECTION_PROFILES,
            ID.unique(),
            {
                user_id: user.$id,
                pseudo: pseudo,
                role: role,
                email: email
            }
        );

        currentUser = { id: user.$id, ...user, pseudo, role };
        localStorage.setItem('dnd_user', JSON.stringify(currentUser));
        return { success: true, user: currentUser };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

// Sign out
async function signOut() {
    try {
        await account.deleteSession('current');
    } catch (e) {
        console.warn('Signout warning:', e);
    } finally {
        currentUser = null;
        localStorage.removeItem('dnd_user');
        navigateTo('login');
    }
}

// Get current user
function getUser() {
    if (!currentUser) {
        const stored = localStorage.getItem('dnd_user');
        if (stored) {
            currentUser = JSON.parse(stored);
        }
    }
    return currentUser;
}

// Check role
function isMJ() {
    const user = getUser();
    return user && user.role === 'mj';
}

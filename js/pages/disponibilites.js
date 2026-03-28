// ===== Disponibilités du Groupe (Appwrite) =====

let playersData = []; // Real profiles from DB
let myAvailability = {}; // Object mapping date string to array of slot availability [0, 0]
let allAvailabilities = {}; // Object mapping user_id -> { dateKey -> [slot0, slot1] }
let isLoadingData = false;
let myAvailDocuments = {}; // Store document IDs to update instead of create

async function loadAvailabilityData() {
  if (isLoadingData) return;
  isLoadingData = true;

  try {
    // 1. Fetch real players
    const pResponse = await databases.listDocuments(
      APPWRITE_DB_ID,
      APPWRITE_COLLECTION_PROFILES,
      [Query.limit(100)]
    );
    playersData = pResponse.documents || [];

    // 2. Fetch latest ACTIVE campaign if none is active
    if (!activeCampaign) {
      const cResponse = await databases.listDocuments(
        APPWRITE_DB_ID,
        APPWRITE_COLLECTION_CAMPAIGNS,
        [
            Query.equal('status', 'proposée'),
            Query.orderDesc('$createdAt'),
            Query.limit(1)
        ]
      );
      if (cResponse.documents.length > 0) activeCampaign = cResponse.documents[0];
    }

    // 3. Fetch ALL availabilities for this campaign (all players)
    const user = getUser();
    if (activeCampaign) {
      const aResponse = await databases.listDocuments(
        APPWRITE_DB_ID,
        APPWRITE_COLLECTION_AVAILABILITIES,
        [Query.equal('campaign_id', activeCampaign.$id), Query.limit(500)]
      );
      
      const avails = aResponse.documents;
      
      if (avails) {
        // Reset
        allAvailabilities = {};
        myAvailability = {};
        myAvailDocuments = {};
        
        avails.forEach(av => {
          // Store in allAvailabilities keyed by user_id
          if (!allAvailabilities[av.user_id]) allAvailabilities[av.user_id] = {};
          allAvailabilities[av.user_id][av.date_key] = av.slots.map(s => s ? 1 : 0);
          
          // Also store in myAvailability for the current user
          // Note: with Appwrite, user_id is matched with user.id
          if (user && av.user_id === user.id) {
            myAvailability[av.date_key] = av.slots.map(s => s ? 1 : 0);
            myAvailDocuments[av.date_key] = av.$id; // Keep track of the document string
          }
        });
      }
    }

  } catch (err) {
    console.warn('Error loading availability data:', err);
  } finally {
    isLoadingData = false;
    const app = document.getElementById('app');
    if (window.location.hash === '#disponibilites') {
      app.innerHTML = renderDisponibilites(true);
    }
  }
}


function renderDisponibilites(isUpdate = false) {
  if (!isUpdate) {
    // Trigger async load on first entry
    loadAvailabilityData();
  }

  if (!activeCampaign) {
    return `
      <div class="flex flex-col min-h-[100dvh] pb-24">
        <!-- Header -->
        <div class="flex items-center px-4 py-4 bg-background-dark/95 backdrop-blur-md border-b border-primary/10 sticky top-0 z-10">
          <button onclick="navigateTo('dashboard')" class="w-10 h-10 rounded-full hover:bg-white/5 flex items-center justify-center transition-colors">
            <span class="material-symbols-outlined">arrow_back</span>
          </button>
          <h1 class="text-xl font-bold text-center flex-1 pr-10">Disponibilités du Groupe</h1>
        </div>

        <div class="flex-1 overflow-y-auto hide-scrollbar px-4 py-8 flex flex-col items-center justify-center text-center">
          ${isLoadingData ? 
            `<div class="animate-spin text-primary"><span class="material-symbols-outlined text-4xl">sync</span></div><p class="mt-4 text-text-secondary">Chargement de la session...</p>` : 
            `<div class="card p-8 flex flex-col items-center justify-center text-center w-full max-w-sm mx-auto animate-fade-in stagger-1">
              <div class="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                <span class="material-symbols-outlined text-primary text-4xl">event_busy</span>
              </div>
              <h2 class="text-lg font-bold mb-2">Aucune campagne trouvée</h2>
              <p class="text-text-secondary text-sm">Le MJ n'a pas encore proposé de dates pour une nouvelle session.</p>
            </div>`
          }
        </div>
      </div>
    `;
  }

  const campaignDates = activeCampaign.proposed_dates || activeCampaign.dates || [];
  const dates = [...campaignDates].sort((a, b) => a - b);

  // Ensure myAvailability is initialized for the proposed dates
  dates.forEach(d => {
    const key = `${activeCampaign.year}-${activeCampaign.month}-${d}`;
    if (!myAvailability[key]) myAvailability[key] = [0, 0];
  });

  return `
    <div class="flex flex-col min-h-[100dvh] pb-24">
      <!-- Header -->
      <div class="flex items-center px-4 py-4 bg-background-dark/95 backdrop-blur-md border-b border-primary/10 sticky top-0 z-10">
        <button onclick="navigateTo('dashboard')" class="w-10 h-10 rounded-full hover:bg-white/5 flex items-center justify-center transition-colors">
          <span class="material-symbols-outlined">arrow_back</span>
        </button>
        <h1 class="text-xl font-bold text-center flex-1 pr-10">Disponibilités</h1>
      </div>

      <div class="flex-1 overflow-y-auto hide-scrollbar px-4 py-6">
        <!-- Campaign Info -->
        <div class="flex items-center gap-3 mb-4 animate-fade-in">
          <div class="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center border border-primary/30">
            <span class="material-symbols-outlined text-primary">fort</span>
          </div>
          <div>
            <h2 class="text-xl font-bold">${activeCampaign.name}</h2>
            <p class="text-sm text-text-secondary">Dates proposées en ${MONTH_NAMES[activeCampaign.month]} ${activeCampaign.year}</p>
          </div>
        </div>

        ${activeCampaign.lieu ? `
        <div class="flex items-center gap-2 mb-4 px-2 animate-fade-in">
          <span class="material-symbols-outlined text-primary text-lg">location_on</span>
          <span class="text-sm text-text-secondary">${activeCampaign.lieu}</span>
        </div>
        ` : ''}

        ${activeCampaign.items_to_bring && activeCampaign.items_to_bring.length > 0 ? `
        <div class="card p-4 mb-4 animate-fade-in">
          <div class="flex items-center gap-2 mb-2">
            <span class="material-symbols-outlined text-primary text-lg">inventory_2</span>
            <h3 class="font-bold text-sm">À apporter</h3>
          </div>
          <div class="space-y-1">
            ${activeCampaign.items_to_bring.map(item => `
              <label class="flex items-center gap-2 text-sm text-text-secondary cursor-pointer hover:text-white transition-colors">
                <input type="checkbox" class="w-4 h-4 rounded border border-primary/40 bg-surface-dark checked:bg-primary appearance-none cursor-pointer relative
                  after:content-[''] after:absolute after:top-[1px] after:left-[4px] after:w-[5px] after:h-[9px] after:border-r-2 after:border-b-2 after:border-background-dark after:rotate-45 after:hidden checked:after:block"/>
                <span>${item}</span>
              </label>
            `).join('')}
          </div>
        </div>
        ` : ''}

        <!-- Scroll hint -->
        <div class="flex items-center justify-center gap-2 mb-2 text-text-secondary text-xs animate-fade-in stagger-1">
          <span class="material-symbols-outlined text-sm">swipe</span>
          <span>Glissez ou utilisez les flèches pour naviguer</span>
        </div>

        <!-- Availability Table with Scroll Arrows -->
        <div class="relative animate-fade-in stagger-1">
          
          <!-- Table container -->
          <div class="overflow-x-auto hide-scrollbar rounded-xl border border-primary/10" id="avail-scroll-container">
            <table class="w-full border-collapse" id="avail-table">
              <thead>
                <!-- Day headers row WITH arrows embedded -->
                <tr class="bg-surface-dark">
                  <th class="p-2 text-left text-[10px] font-bold uppercase tracking-wider border-b border-primary/20 sticky left-0 bg-surface-dark z-20 min-w-[90px] w-[90px]">
                    <div class="flex items-center justify-between">
                      <span>Joueurs</span>
                      <!-- Left Arrow inside the header -->
                      <button onclick="scrollAvailTable(-200)" class="w-7 h-7 rounded-full bg-primary/90 text-background-dark flex items-center justify-center shadow-lg hover:bg-primary transition-all active:scale-90 ml-1 flex-shrink-0">
                        <span class="material-symbols-outlined" style="font-size:18px;">chevron_left</span>
                      </button>
                    </div>
                  </th>
                  ${dates.map(date => {
    const dateObj = new Date(activeCampaign.year, activeCampaign.month, date);
    const dayName = DAYS[dateObj.getDay()];
    return `
                    <th class="p-3 text-center text-[10px] font-bold uppercase tracking-wider border-b border-l border-primary/20 min-w-[80px]" colspan="2">
                      ${dayName}<br/><span class="text-[9px] font-medium text-text-secondary">${date} ${MONTH_NAMES[activeCampaign.month].substring(0, 3)}</span>
                    </th>
                    `;
  }).join('')}
                  <!-- Right Arrow as last column header -->
                  <th class="p-2 border-b border-l border-primary/20 bg-surface-dark sticky right-0 z-20 w-[40px]">
                    <button onclick="scrollAvailTable(200)" class="w-7 h-7 rounded-full bg-primary/90 text-background-dark flex items-center justify-center shadow-lg hover:bg-primary transition-all active:scale-90">
                      <span class="material-symbols-outlined" style="font-size:18px;">chevron_right</span>
                    </button>
                  </th>
                </tr>
                <!-- Slot sub-headers -->
                <tr class="bg-surface-dark/80">
                  <th class="p-1 border-b border-primary/10 sticky left-0 bg-surface-dark/80 z-20 w-[90px]"></th>
                  ${dates.map(() => `
                    <th class="p-1 text-center border-b border-primary/10 text-[8px] text-text-secondary w-[40px]">14-18h</th>
                    <th class="p-1 text-center border-b border-l border-primary/10 text-[8px] text-text-secondary w-[40px]">Soir</th>
                  `).join('')}
                  <th class="p-1 border-b border-primary/10 sticky right-0 bg-surface-dark/80 z-20"></th>
                </tr>
              </thead>
              <tbody>
                ${renderAvailRows(dates)}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Legend -->
        <div class="card p-4 mt-6 animate-fade-in stagger-2">
          <div class="flex items-center gap-2 mb-3">
            <span class="material-symbols-outlined text-primary text-lg">info</span>
            <h3 class="font-bold">Légende</h3>
          </div>
          <div class="flex items-center gap-6 flex-wrap">
            <div class="flex items-center gap-2">
              <div class="w-5 h-5 rounded bg-primary"></div>
              <span class="text-xs">Disponible</span>
            </div>
            <div class="flex items-center gap-2">
              <div class="w-5 h-5 rounded bg-rose-500/80"></div>
              <span class="text-xs">Indisponible</span>
            </div>
            <div class="flex items-center gap-2">
              <div class="w-5 h-5 rounded" style="background: rgba(19, 236, 91, 0.15); border: 1px solid rgba(19, 236, 91, 0.2);"></div>
              <span class="text-xs">Pas encore répondu</span>
            </div>
          </div>
          <p class="text-[10px] mt-3 text-text-secondary">Cliquez sur vos propres cases pour basculer entre Disponible (Vert) et Indisponible (Rouge).</p>
        </div>
      </div>

      <!-- Save Button -->
      <div class="px-4 pb-4">
        <button onclick="saveAvailability()" class="btn-primary animate-fade-in stagger-3">
          <span class="material-symbols-outlined">save</span>
          Enregistrer mes disponibilités
        </button>
      </div>
    </div>
  `;
}

function renderAvailRows(dates) {
  const user = getUser();
  const userId = user ? user.id : null;

  return playersData.map((player, pi) => {
    // Robust check for self: compare current user id to profile user_id
    const isSelf = player.user_id === userId || (user && player.user_id === user.user_id);
    const displayName = isSelf ? player.pseudo + ' (Moi)' : player.pseudo;
    const cells = [];
    
    dates.forEach((date, dateIndex) => {
      const key = `${activeCampaign.year}-${activeCampaign.month}-${date}`;
      for (let s = 0; s < 2; s++) { // 0=Aprem, 1=Soir
        let isAvail, hasResponded;
        if (isSelf) {
          // Current user: use local myAvailability state
          isAvail = myAvailability[key] ? myAvailability[key][s] : 0;
          hasResponded = true; // Self always has a state
        } else {
          // Other players: use real data from allAvailabilities
          const playerAvails = allAvailabilities[player.user_id];
          if (playerAvails && playerAvails[key] !== undefined) {
            isAvail = playerAvails[key][s];
            hasResponded = true;
          } else {
            isAvail = 0;
            hasResponded = false;
          }
        }
        const cls = hasResponded ? (isAvail ? 'available' : 'unavailable') : 'unknown';
        const clickable = isSelf ? `onclick="toggleMyAvail('${key}', ${s})"` : '';
        const cursorCls = isSelf ? 'cursor-pointer hover:scale-105 active:scale-95' : 'opacity-80';
        const borderL = s === 1 ? 'border-l border-primary/10' : '';
        cells.push(`<td class="p-2 ${borderL}"><div class="avail-cell ${cls} ${cursorCls} mx-auto transition-transform" ${clickable}></div></td>`);
      }
    });

    const nameClass = isSelf ? 'text-primary font-bold' : '';
    const bgClass = isSelf ? 'bg-[#142e1f]' : 'bg-background-dark';

    return `
      <tr class="${isSelf ? 'bg-primary/5' : ''}">
        <td class="p-3 text-sm sticky left-0 ${bgClass} z-20 border-r border-primary/20 ${nameClass}" style="background-color: ${isSelf ? '#142e1f' : '#102216'};">${displayName}</td>
        ${cells.join('')}
        <td class="sticky right-0 z-20 w-[40px]" style="background-color: ${isSelf ? '#142e1f' : '#102216'};"></td>
      </tr>
    `;
  }).join('');
}

function toggleMyAvail(dateKey, slotIndex) {
  if (!myAvailability[dateKey]) myAvailability[dateKey] = [0, 0];
  myAvailability[dateKey][slotIndex] = myAvailability[dateKey][slotIndex] ? 0 : 1;
  
  const tbody = document.querySelector('#avail-table tbody');
  if (tbody) {
    const campaignDates = activeCampaign.proposed_dates || activeCampaign.dates || [];
    const dates = [...campaignDates].sort((a, b) => a - b);
    tbody.innerHTML = renderAvailRows(dates);
  } else {
    // If tbody not found, full refresh
    const app = document.getElementById('app');
    app.innerHTML = renderDisponibilites(true);
  }
}

function scrollAvailTable(amount) {
  const container = document.getElementById('avail-scroll-container');
  if (container) {
    // Scroll by roughly one or two columns
    container.scrollBy({ left: amount, behavior: 'smooth' });
  }
}

async function saveAvailability() {
  const user = getUser();
  if (!user || !activeCampaign) {
    showToast('❌ Erreur : session ou utilisateur non trouvé.');
    return;
  }

  const btn = document.querySelector('button[onclick="saveAvailability()"]');
  const origin = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = 'Enregistrement...';

  try {
    const entries = Object.entries(myAvailability);
    if (entries.length === 0) {
      showToast('⚠️ Aucune disponibilité à enregistrer. Cliquez sur vos cases d\'abord !');
      return;
    }

    for (const [dateKey, slots] of entries) {
      const data = {
        campaign_id: activeCampaign.$id,
        user_id: user.id,
        date_key: dateKey,
        slots: slots.map(s => !!s)
      };

      // Upsert logic for Appwrite
      if (myAvailDocuments[dateKey]) {
        // Document exists, update it
        await databases.updateDocument(
          APPWRITE_DB_ID,
          APPWRITE_COLLECTION_AVAILABILITIES,
          myAvailDocuments[dateKey],
          data
        );
      } else {
        // Document doesn't exist locally, double check via search just in case
        const aResponse = await databases.listDocuments(
            APPWRITE_DB_ID,
            APPWRITE_COLLECTION_AVAILABILITIES,
            [
                Query.equal('campaign_id', activeCampaign.$id),
                Query.equal('user_id', user.id),
                Query.equal('date_key', dateKey)
            ]
        );
        
        if (aResponse.documents.length > 0) {
             const existingId = aResponse.documents[0].$id;
             myAvailDocuments[dateKey] = existingId;
             await databases.updateDocument(
                APPWRITE_DB_ID,
                APPWRITE_COLLECTION_AVAILABILITIES,
                existingId,
                data
            );
        } else {
            // Truly create
            const newDoc = await databases.createDocument(
                APPWRITE_DB_ID,
                APPWRITE_COLLECTION_AVAILABILITIES,
                ID.unique(),
                data
            );
            myAvailDocuments[dateKey] = newDoc.$id;
        }
      }
    }

    showToast('Disponibilités enregistrées ! ✨');
  } catch (err) {
    console.error('[saveAvailability] Error:', err);
    showToast('❌ Erreur : ' + (err.message || 'Problème de sauvegarde.'));
  } finally {
    btn.disabled = false;
    btn.innerHTML = origin;
  }
}

function showToast(message) {
  const toast = document.createElement('div');
  toast.className = 'fixed top-4 left-1/2 -translate-x-1/2 bg-primary text-background-dark font-bold px-6 py-3 rounded-xl shadow-lg z-[100] animate-slide-up text-center w-[90%] max-w-sm';
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.3s';
    setTimeout(() => toast.remove(), 300);
  }, 3500); // 3.5 seconds reading time
}

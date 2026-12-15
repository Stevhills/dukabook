const API_BASE = "https://dukabook.onrender.com/api";
const APP_VERSION = "1.9";

let sales = JSON.parse(localStorage.getItem("shopSales")) || [];
let debts = JSON.parse(localStorage.getItem("shopDebts")) || [];
let stocks = JSON.parse(localStorage.getItem("shopStocks")) || [];
let expenses = JSON.parse(localStorage.getItem("shopExpenses")) || [];
let batches = JSON.parse(localStorage.getItem("shopBatches")) || [];
let monthlyArchive = JSON.parse(localStorage.getItem("shopMonthlyArchive")) || [];
let agentBalances = JSON.parse(localStorage.getItem("shopAgentBalances")) || {
  cash: 0,
  mtn: 0,
  airtel: 0,
  bank: 0
};
let poultryFlocks = JSON.parse(localStorage.getItem("shopPoultryFlocks")) || [];
let poultryEggsCollected = parseInt(localStorage.getItem("shopPoultryEggsCollected")) || 0;
let poultryFeedBagsUsed = parseFloat(localStorage.getItem("shopPoultryFeedBagsUsed")) || 0;
let templates = JSON.parse(localStorage.getItem("shopBatchTemplates")) || [
  { name: "Book Binding Standard", steps: ["Buy Papers", "Ruling", "Counting", "Sewing", "Binding Glue", "Wrapping"] }
];

let ownerName = localStorage.getItem("shopOwnerName") || "";
let ownerPhone = localStorage.getItem("shopOwnerPhone") || "";
let businessName = localStorage.getItem("shopBusinessName") || "";
let businessType = localStorage.getItem("shopBusinessType") || "RETAIL";
let ownerPin = localStorage.getItem("shopOwnerPin") || "1234";
let currentLang = localStorage.getItem("dukabookLang") || "EN";
let hasPendingSync = localStorage.getItem("dukabookPendingSync") === "true";
let tourStep = parseInt(localStorage.getItem("dukabookTourStep") || "1");
let tourDismissed = localStorage.getItem("dukabookTourDismissed") === "true";
let showProfit = false;
let activeDateKey = localStorage.getItem("dukabookActiveDateKey") || new Date().toDateString();
let dayOpeningStamp = localStorage.getItem("dukabookOpeningStamp") || "";

let cashSalesTotal = 0;
let mtnSalesTotal = 0;
let airtelSalesTotal = 0;
let cardSalesTotal = 0;
let allSalesTotal = 0;
let expensesGrandTotal = 0;
let drawerCashExpected = 0;
let trueNetProfit = 0;
let totalExpectedStockSales = 0;
let totalMabanjaOwed = 0;

let agentDepositsTotal = 0;
let agentWithdrawsTotal = 0;
let agentGrossCommission = 0;

function getCurrentDateTime() {
  let now = new Date();
  let dateStr = now.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  let timeStr = now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
  return dateStr + " • " + timeStr;
}

if (dayOpeningStamp === "") {
  dayOpeningStamp = getCurrentDateTime();
  localStorage.setItem("dukabookOpeningStamp", dayOpeningStamp);
}

function checkAutomaticNewDay() {
  let todayKey = new Date().toDateString();
  if (activeDateKey !== todayKey) {
    if (sales.length > 0 || expenses.length > 0) {
      calculateTotals();
      let daySummaryRevenue = businessType === "MOMO_AGENT" ? agentGrossCommission : allSalesTotal;
      monthlyArchive.unshift({
        dateLabel: dayOpeningStamp + " to " + getCurrentDateTime(),
        totalSales: daySummaryRevenue,
        totalExpenses: expensesGrandTotal,
        netSales: daySummaryRevenue - expensesGrandTotal,
        salesList: sales
      });
      localStorage.setItem("shopMonthlyArchive", JSON.stringify(monthlyArchive));
    }
    sales = [];
    expenses = [];
    poultryEggsCollected = 0;
    poultryFeedBagsUsed = 0;
    localStorage.setItem("shopSales", JSON.stringify(sales));
    localStorage.setItem("shopExpenses", JSON.stringify(expenses));
    localStorage.setItem("shopPoultryEggsCollected", "0");
    localStorage.setItem("shopPoultryFeedBagsUsed", "0");
    activeDateKey = todayKey;
    dayOpeningStamp = getCurrentDateTime();
    localStorage.setItem("dukabookActiveDateKey", activeDateKey);
    localStorage.setItem("dukabookOpeningStamp", dayOpeningStamp);
  }
}

function compressImageFile(fileObj, callbackFn) {
  let reader = new FileReader();
  reader.onload = function(e) {
    let img = new Image();
    img.onload = function() {
      let canvas = document.createElement("canvas");
      let maxSide = 140;
      let w = img.width;
      let h = img.height;
      if (w > h) {
        if (w > maxSide) {
          h = Math.round(h * (maxSide / w));
          w = maxSide;
        }
      } else {
        if (h > maxSide) {
          w = Math.round(w * (maxSide / h));
          h = maxSide;
        }
      }
      canvas.width = w;
      canvas.height = h;
      let ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, w, h);
      let compressedDataUrl = canvas.toDataURL("image/jpeg", 0.65);
      callbackFn(compressedDataUrl);
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(fileObj);
}
const LANG_DICT = {
  EN: {
    langBtn: "Luganda",
    welcomeTitle: "Welcome to DukaBook!",
    welcomeDesc: "Register your business once to unlock your tailored offline & cloud notebook.",
    regType: "Select Your Business Type (Tailors Your Screen & Reports)",
    regName: "Your Full Name",
    regPhone: "Your Phone Number (WhatsApp / MoMo)",
    regShop: "Your Shop / Farm / Business Name",
    startApp: "Save & Open My DukaBook",
    restoreWelcome: "Already Registered? Restore from Cloud",
    navSales: "Sales",
    navStock: "Stock",
    navBatch: "Batch",
    navDebt: "Mabanja",
    navExpenses: "Expenses",
    titleSales: "Daily Sales & Cash Drawer",
    cashDrawer: "Expected Cash in Drawer:",
    totalSales: "Total Day Sales:",
    shelfSales: "Expected Sales on Shelf:",
    netProfit: "Owner Net Profit:",
    pickStock: "Pick Item from Stock (Auto-Deducts Quantity)",
    itemName: "Item / Service Name",
    qtySold: "Quantity or Portion Sold (e.g. 1, 0.5 Half, 0.25 Quarter)",
    portionFull: "1 Full",
    portionHalf: "1/2 Half (0.5)",
    portionQuarter: "1/4 Quarter (0.25)",
    portionTwo: "2 Units",
    sellPrice: "Total Agreed Selling Price (UGX)",
    costPrice: "Total Cost Price (UGX - Optional)",
    payMethod: "Payment Method",
    saveSale: "Save Sale & Deduct Stock",
    thItem: "Item & Time",
    thQty: "Qty / Type",
    thPay: "Pay / Net",
    thAmt: "Amount",
    thVoid: "Void",
    toggleProfit: "Show / Hide Owner Net Profit (PIN)",
    titleStock: "Shop Stock & Shelf Value",
    stockCount: "Total Products Listed:",
    stockVal: "Total Expected Sales Value:",
    bulkClass: "Shop Class / Category",
    bulkName: "Item Name (Auto-detects existing items to prevent duplicates)",
    bulkQty: "Quantity to Add in Stock (e.g. 50 kg or 25 Bars)",
    bulkCost: "Buying Cost per 1 Full Unit (UGX)",
    bulkPrice: "Selling Price per 1 Full Unit (UGX)",
    addStock: "+ Add / Update Item in Stock",
    searchStock: "Search or Filter Stock",
    titleBatch: "Step-by-Step Production Batch",
    startBatch: "Start Production Batch",
    titleDebt: "Mabanja Customer Credit Book",
    totalDebt: "Total Unpaid Mabanja:",
    debtCount: "Customers Owing:",
    debtorName: "Customer / Contractor Name",
    debtorPhone: "Customer Phone (e.g. 0772123456)",
    debtItem: "Items / Site Details",
    debtAmt: "Total Amount Owed (UGX)",
    addDebt: "Save to Credit Book",
    titleExp: "Expenses & Daily Closing Report",
    expTotal: "Today's Cash Expenses:",
    logExp: "Log Daily Cash Expense",
    addExp: "Save Cash Expense"
  },
  LUG: {
    langBtn: "English",
    welcomeTitle: "Tukusanyukidde ku DukaBook!",
    welcomeDesc: "Wandiika bizinensi yo omulundi gumu otandike okukozesa ekitabo kyo.",
    regType: "Londa Ekika kya Bizinensi yo",
    regName: "Amannya go gonna",
    regPhone: "Ennamba y'essimu yo (WhatsApp / MoMo)",
    regShop: "Erinnya ly'Edduuka / Ffaamu / Bizinensi yo",
    startApp: "Tereka & Ggulawo DukaBook",
    restoreWelcome: "Wewandiisa Dda? Komyawo Ebintu mu Cloud",
    navSales: "Okutunda",
    navStock: "Ebintu",
    navBatch: "Okukola",
    navDebt: "Amabanja",
    navExpenses: "Ebisasaanyiziddwa",
    titleSales: "Okutunda kw'Olunaku & Ddrowa",
    cashDrawer: "Ssente ezisuubirwa mu Ddrowa:",
    totalSales: "Okutunda kwonna okw'Olunaku:",
    shelfSales: "Ssente ezisuubirwa mu Bintu ebisigadde:",
    netProfit: "Amagoba ga Nannyini Bizinensi:",
    pickStock: "Londa Ekintu mu Stock (Kikendeeza obungi kyokka)",
    itemName: "Erinnya ly'Ekintu oba Omulimu",
    qtySold: "Obungi oba Ekitundu (1, 0.5 Kitundu, 0.25 Kota)",
    portionFull: "1 Kyonna",
    portionHalf: "1/2 Kitundu (0.5)",
    portionQuarter: "1/4 Kota (0.25)",
    portionTwo: "2 Ebintu",
    sellPrice: "Omuwendo gwonna gwe bakkiriziganyizza (UGX)",
    costPrice: "Omuwendo gwe wakigulako (UGX - Si kya tteeka)",
    payMethod: "Engeri y'Okusasula",
    saveSale: "Tereka Okutunda",
    thItem: "Ekintu & Essaawa",
    thQty: "Obungi",
    thPay: "Enkola",
    thAmt: "Ssente",
    thVoid: "Sazaamu",
    toggleProfit: "Laga / Kweka Amagoba (PIN)",
    titleStock: "Ebintu ebiri mu Dduuka (Stock)",
    stockCount: "Ebintu byonna ebiwandiikiddwa:",
    stockVal: "Omuwendo gw'Ebintu byonna ebiri mu dduuka:",
    bulkClass: "Ekika ky'Ebintu",
    bulkName: "Erinnya ly'Ekintu (Kiziyiza okuddiŋŋana)",
    bulkQty: "Obungi bw'oyongerako kati",
    bulkCost: "Omuwendo ogugula 1 (UGX)",
    bulkPrice: "Omuwendo ogutunda 1 (UGX)",
    addStock: "+ Gatta Ekintu mu Stock",
    searchStock: "Noonya Ekintu mu Stock",
    titleBatch: "Okukola Ebintu Omutendera ku Mutendera",
    startBatch: "Tandika Okukola Ebintu",
    titleDebt: "Ekitabo ky'Amabanja ga Bakasitoma",
    totalDebt: "Amabanja gonna agatasasuddwa:",
    debtCount: "Abantu abalina amabanja:",
    debtorName: "Erinnya lya Kasitoma",
    debtorPhone: "Essimu ya Kasitoma (0772...)",
    debtItem: "Ebintu bye yatwala",
    debtAmt: "Ssente zonna z'abanja (UGX)",
    addDebt: "Tereka mu Kitabo ky'Amabanja",
    titleExp: "Ebisasaanyiziddwa & Alipoota y'Olunaku",
    expTotal: "Ssente ezisaasaanyiziddwa leero:",
    logExp: "Wandiika Ssente ezisaasaanyiziddwa",
    addExp: "Tereka Ssente ezisaasaanyiziddwa"
  }
};

const HELP_GUIDES = {
  SALES: {
    EN: "<strong>How Daily Sales Works:</strong><br>1. Pick an item from Stock (or tap a quick preset) and choose the portion (1, ½, ¼).<br>2. Tap Cash, MTN MoMo, Airtel, or Card.<br>3. Tap Save—your drawer and stock update automatically!",
    LUG: "<strong>Engeri Okutunda gye Kukola:</strong><br>1. Londa ekintu mu Stock oba nyiga ku kipimo (1, ½, ¼).<br>2. Londa engeri y'okusasula (Cash, MTN MoMo, Airtel, oba Card).<br>3. Nyiga Tereka—ddrowa yo ne stock byekola byokka!"
  },
  STOCK: {
    EN: "<strong>How Stock & Flock Management Works:</strong><br>1. Add your items, prices, or poultry flocks once.<br>2. If you type an existing item name, DukaBook adds onto it without duplicating.<br>3. Empty shelf? Tap <strong>Load Sample Starter Data</strong> to practice!",
    LUG: "<strong>Engeri y'Okuteeka Ebintu mu Stock:</strong><br>1. Wandiika ebintu byo n'emiwendo gyabyo omulundi gumu.<br>2. Bw'owandiika ekintu ekiriko dda, DukaBook ekyongerako obungi bwokka.<br>3. Nyiga <strong>Load Sample Starter Data</strong> okwegezaamu amangu!"
  },
  BATCH: {
    EN: "<strong>How Production & Vaccines Work:</strong><br>1. Makers track raw materials and stage costs before moving finished goods to Stock.<br>2. Poultry farmers view automatic Uganda vaccine schedules and mark doses done.",
    LUG: "<strong>Okukola Ebintu & Okugema Enkoko:</strong><br>1. Abakola ebintu bawandiika ssente za buli mutendera.<br>2. Abalunzi b'enkoko balaba ennaku z'okugema (Newcastle, Gumboro) ne bateekako akabonero nga biwedde."
  },
  DEBTS: {
    EN: "<strong>How Mabanja (Customer Credit) Works:</strong><br>1. Record any customer who takes goods or services on credit.<br>2. When they pay (in full or part), tap <strong>Pay</strong>—DukaBook automatically adds the cash into today's drawer!",
    LUG: "<strong>Engeri y'Ekitabo ky'Amabanja:</strong><br>1. Wandiika kasitoma atutte ebintu ku bbanja.<br>2. Bw'asasula (byonna oba kitundu), nyiga <strong>Pay</strong>—ssente zigenda butereevu mu ddrowa ya leero!"
  },
  EXPENSES: {
    EN: "<strong>How Expenses & Closing Reports Work:</strong><br>1. Log cash spent on lunch, boda, feed, or yaka—it deducts from Expected Cash in Drawer.<br>2. Print your black-and-white report or send it to Owner WhatsApp with one tap.",
    LUG: "<strong>Ebisasaanyiziddwa & Alipoota y'Olunaku:</strong><br>1. Wandiika ssente ezivudde mu ddrowa (emmere, boda, emmere y'enkoko).<br>2. Kuba alipoota ku kyapa oba giweereze ku WhatsApp ya nannyini bizinensi!"
  }
};
function toggleSectionHelp(sectionKey) {
  let guideObj = HELP_GUIDES[sectionKey] || HELP_GUIDES.SALES;
  let contentHtml = currentLang === "LUG" ? guideObj.LUG : guideObj.EN;
  let boxId = "helpBox_" + sectionKey;
  let box = document.getElementById(boxId);

  if (!box) {
    let pageMap = {
      SALES: "pageSales",
      STOCK: "pageStock",
      BATCH: "pageBatch",
      DEBTS: "pageDebt",
      EXPENSES: "pageExpenses"
    };
    let parentPage = document.getElementById(pageMap[sectionKey] || "pageSales");
    if (parentPage) {
      box = document.createElement("div");
      box.id = boxId;
      box.style.cssText = "background:#eff6ff; border:1px solid #93c5fd; border-radius:8px; padding:10px 12px; font-size:12px; margin-bottom:10px; color:#1e293b; line-height:1.5;";
      box.innerHTML = contentHtml;
      parentPage.insertBefore(box, parentPage.children[1]);
    } else {
      alert(contentHtml.replace(/<[^>]*>/g, " "));
    }
  } else if (box.classList.contains("hidden")) {
    box.innerHTML = contentHtml;
    box.classList.remove("hidden");
  } else {
    box.classList.add("hidden");
  }
}
function togglePageHelp(sectionKey) {
  toggleSectionHelp(sectionKey);
}


function updateSpotlightCoach() {
    let banner = ensureSpotlightBannerExists();
  let titleEl = document.getElementById("coachStepTitle");
  let descEl = document.getElementById("coachStepDesc");
  let tabSales = document.getElementById("tabSales");
  let tabStock = document.getElementById("tabStock");
  let tabExpenses = document.getElementById("tabExpenses");

  if (tabSales) tabSales.classList.remove("tour-glow");
  if (tabStock) tabStock.classList.remove("tour-glow");
  if (tabExpenses) tabExpenses.classList.remove("tour-glow");

  if (!banner || tourDismissed || ownerName === "") {
    if (banner) banner.classList.add("hidden");
  } else {
    banner.classList.remove("hidden");
    if (tourStep === 1) {
      if (businessType === "SERVICE") {
        tourStep = 2;
        localStorage.setItem("dukabookTourStep", "2");
      } else {
        titleEl.innerText = currentLang === "LUG" ? "Omutendera 1 ku 3: Teeka Ebintu mu Stock" : "Step 1 of 3: Add Your First Stock / Flock";
        descEl.innerText = currentLang === "LUG" ? "Nyiga ku 'Ebintu' (Stock) wansi okuteekamu ebintu byo oba okwegezaamu." : "Tap the glowing Stock / Flock tab below to add your first item (or load sample data to practice).";
        if (tabStock) tabStock.classList.add("tour-glow");
      }
    }
    if (tourStep === 2) {
      titleEl.innerText = currentLang === "LUG" ? "Omutendera 2 ku 3: Wandiika Okutunda" : "Step 2 of 3: Record Your First Sale";
      descEl.innerText = currentLang === "LUG" ? "Nyiga ku 'Okutunda' (Sales) owandiike ky'otunze olabe ssente bwe zigenda mu ddrowa." : "Tap the glowing Sales tab, pick an item, and tap Save to watch your drawer update automatically.";
      if (tabSales) tabSales.classList.add("tour-glow");
    }
    if (tourStep === 3) {
      titleEl.innerText = currentLang === "LUG" ? "Omutendera 3 ku 3: Laba Alipoota y'Olunaku" : "Step 3 of 3: Check Your Closing Report";
      descEl.innerText = currentLang === "LUG" ? "Nyiga ku 'Ebisasaanyiziddwa' (Expenses) olabe alipoota yo n'okugiweereza ku WhatsApp!" : "Tap the glowing Expenses tab to view your printable Closing Report and WhatsApp summary!";
      if (tabExpenses) tabExpenses.classList.add("tour-glow");
    }
  }
}

function advanceTourTo(nextStepNum) {
  if (!tourDismissed && tourStep < nextStepNum) {
    tourStep = nextStepNum;
    localStorage.setItem("dukabookTourStep", String(tourStep));
    updateSpotlightCoach();
  }
}

function dismissSpotlightTour() {
  tourDismissed = true;
  localStorage.setItem("dukabookTourDismissed", "true");
  updateSpotlightCoach();
}

function restartSpotlightTour() {
  tourDismissed = false;
  tourStep = 1;
  localStorage.setItem("dukabookTourDismissed", "false");
  localStorage.setItem("dukabookTourStep", "1");
  openPage("STOCK");
  updateSpotlightCoach();
}

function ensureSpotlightBannerExists() {
  let banner = document.getElementById("spotlightCoachBanner");
  let container = document.getElementById("mainAppContainer");
  if (!banner && container) {
    banner = document.createElement("div");
    banner.id = "spotlightCoachBanner";
    banner.className = "no-print";
    banner.style.cssText = "background:#fef9c3; border:2px solid #eab308; border-radius:10px; padding:10px 12px; margin-bottom:10px;";
    banner.innerHTML =
      "<div style='display:flex; justify-content:space-between; align-items:center;'>" +
      "<strong id='coachStepTitle' style='color:#854d0e; font-size:13px;'>Step 1 of 3</strong>" +
      "<button type='button' onclick='dismissSpotlightTour()' style='background:none; border:none; color:#854d0e; font-weight:bold; cursor:pointer; font-size:12px;'>Skip Tour ✕</button>" +
      "</div>" +
      "<p id='coachStepDesc' style='margin:4px 0 0 0; font-size:12px; color:#713f12;'></p>";
    container.insertBefore(banner, container.firstChild);
  }
  return banner;
}

function restartGuidedTour() {
  restartSpotlightTour();
}


function loadSampleStarterData() {
  if (businessType === "POULTRY") {
    if (poultryFlocks.length === 0) {
      poultryFlocks.push({
        id: Date.now(),
        name: "Batch A — Broilers (Starter)",
        birdType: "BROILER",
        startQty: 300,
        aliveQty: 296,
        deadQty: 4,
        chickCost: 750000,
        feedCost: 420000,
        medCost: 65000,
        startDate: new Date(Date.now() - 14 * 86400000).toISOString().split("T")[0],
        doneVaccines: ["Day 1: Marek's & IB", "Day 7: Newcastle (Lasota)"]
      });
      poultryFlocks.push({
        id: Date.now() + 1,
        name: "House 2 — Isa Brown Layers",
        birdType: "LAYER",
        startQty: 500,
        aliveQty: 492,
        deadQty: 8,
        chickCost: 2250000,
        feedCost: 1850000,
        medCost: 140000,
        startDate: new Date(Date.now() - 145 * 86400000).toISOString().split("T")[0],
        doneVaccines: ["Day 1: Marek's & IB", "Day 7: Newcastle (Lasota)", "Day 14: Gumboro (IBD)", "Week 3: Newcastle Booster", "Week 6: Fowl Pox"]
      });
      localStorage.setItem("shopPoultryFlocks", JSON.stringify(poultryFlocks));
    }
    if (stocks.length === 0) {
      stocks = [
        { category: "Eggs & Trays", name: "Tray of Fresh Eggs (30 Eggs)", unit: "Tray", qty: 24, cost: 9500, price: 12000, photo: "" },
        { category: "Broiler Chicken", name: "Dressed Broiler Chicken", unit: "Bird", qty: 45, cost: 11000, price: 15000, photo: "" },
        { category: "Farm By-Products", name: "Chicken Manure (50kg Sack)", unit: "Bag", qty: 18, cost: 2000, price: 8000, photo: "" }
      ];
      localStorage.setItem("shopStocks", JSON.stringify(stocks));
    }
  } else if (businessType === "HARDWARE") {
    stocks = [
      { category: "Cement & Iron Sheets", name: "Tororo Cement (50kg)", unit: "Bag", qty: 40, cost: 29500, price: 32000, photo: "" },
      { category: "Nails, Wire & Paint", name: "Roofing Nails (4-inch)", unit: "kg", qty: 50, cost: 6500, price: 8500, photo: "" },
      { category: "Nails, Wire & Paint", name: "Sadolin Silk Vinyl Paint (4L)", unit: "Tin", qty: 12, cost: 48000, price: 56000, photo: "" }
    ];
    localStorage.setItem("shopStocks", JSON.stringify(stocks));
  } else {
    stocks = [
      { category: "Food & Dry Goods", name: "Kakira Sugar (Sack)", unit: "kg", qty: 50, cost: 3800, price: 4500, photo: "" },
      { category: "Soap & Cleaning", name: "White Star Bar Soap", unit: "Bar", qty: 25, cost: 3400, price: 4000, photo: "" },
      { category: "Food & Dry Goods", name: "Fortune Cooking Oil", unit: "Litre", qty: 20, cost: 7200, price: 8500, photo: "" },
      { category: "Food & Dry Goods", name: "Super Posho Grade 1", unit: "kg", qty: 60, cost: 2100, price: 2600, photo: "" }
    ];
    localStorage.setItem("shopStocks", JSON.stringify(stocks));
  }
  markDataChanged();
  updateStockScreen();
  updateSalesScreen();
  advanceTourTo(2);
  alert("Sample starter items loaded! You can now practice recording a sale or edit their prices anytime.");
}
function applyBusinessTypeUI() {
  let d = LANG_DICT[currentLang] || LANG_DICT.EN;
  let tabStock = document.getElementById("tabStock");
  let tabBatch = document.getElementById("tabBatch");
  let navSales = document.getElementById("navTxtSales");
  let navStock = document.getElementById("navTxtStock");
  let navBatch = document.getElementById("navTxtBatch");
  let navDebt = document.getElementById("navTxtDebt");
  let titleSales = document.getElementById("titlePageSales");
  let titleStock = document.getElementById("titlePageStock");
  let titleBatch = document.getElementById("titlePageBatch");
  let titleDebt = document.getElementById("titlePageDebt");
  let btnSaveSale = document.getElementById("btnSaveSale");

  let stdStats = document.getElementById("standardSalesStats");
  let agentStats = document.getElementById("momoAgentStats");
  let poultryStats = document.getElementById("poultrySalesStats");
  let stdForm = document.getElementById("standardSalesForm");
  let agentForm = document.getElementById("momoAgentForm");
  let poultryEggForm = document.getElementById("poultryEggLogForm");

  let stdStockMgr = document.getElementById("standardStockManager");
  let agentFloatMgr = document.getElementById("agentFloatManager");
  let poultryFlockMgr = document.getElementById("poultryFlockManager");

  let stdBatchMgr = document.getElementById("standardBatchManager");
  let poultryVaccineMgr = document.getElementById("poultryVaccineManager");

  let stockPicker = document.getElementById("stockPickerWrapper");
  let servicePresets = document.getElementById("serviceQuickPresets");
  let serviceStaff = document.getElementById("serviceStaffWrapper");
  let qtyPortionWrap = document.getElementById("qtyAndPortionWrapper");
  let costWrap = document.getElementById("costPriceWrapper");
  let shelfRow = document.getElementById("shelfValStatRow");
  let portionRow = document.getElementById("portionButtonsRow");

  tabStock.classList.remove("hidden");
  tabBatch.classList.remove("hidden");
  stdStats.classList.remove("hidden");
  agentStats.classList.add("hidden");
  if (poultryStats) poultryStats.classList.add("hidden");
  stdForm.classList.remove("hidden");
  agentForm.classList.add("hidden");
  if (poultryEggForm) poultryEggForm.classList.add("hidden");
  stdStockMgr.classList.remove("hidden");
  agentFloatMgr.classList.add("hidden");
  if (poultryFlockMgr) poultryFlockMgr.classList.add("hidden");
  if (stdBatchMgr) stdBatchMgr.classList.remove("hidden");
  if (poultryVaccineMgr) poultryVaccineMgr.classList.add("hidden");

  stockPicker.classList.remove("hidden");
  servicePresets.classList.add("hidden");
  serviceStaff.classList.add("hidden");
  qtyPortionWrap.classList.remove("hidden");
  costWrap.classList.remove("hidden");
  shelfRow.classList.remove("hidden");

  if (businessType === "POULTRY") {
    navSales.innerText = "Farm Sales";
    navStock.innerText = "Flock & Feed";
    navBatch.innerText = "Vaccines";
    titleSales.innerText = "Poultry Sales & Daily Egg Collection";
    titleStock.innerText = "Chicken Flocks, Mortality & Feed";
    titleBatch.innerText = "Poultry Vaccination & Health Schedule";
    if (poultryStats) poultryStats.classList.remove("hidden");
    if (poultryEggForm) poultryEggForm.classList.remove("hidden");
    if (poultryFlockMgr) poultryFlockMgr.classList.remove("hidden");
    if (stdBatchMgr) stdBatchMgr.classList.add("hidden");
    if (poultryVaccineMgr) poultryVaccineMgr.classList.remove("hidden");
    servicePresets.classList.remove("hidden");

    document.getElementById("servicePresetButtons").innerHTML =
      "<button type='button' class='portion-btn' onclick=\"fillServicePreset('Tray of Eggs (30)', 12000)\">1 Tray Eggs (12k)</button>" +
      "<button type='button' class='portion-btn' onclick=\"fillServicePreset('Half Tray Eggs (15)', 6000)\">1/2 Tray (6k)</button>" +
      "<button type='button' class='portion-btn' onclick=\"fillServicePreset('Broiler Chicken', 15000)\">1 Broiler (15k)</button>" +
      "<button type='button' class='portion-btn' onclick=\"fillServicePreset('Off-Layer Chicken', 13000)\">Off-Layer (13k)</button>" +
      "<button type='button' class='portion-btn' onclick=\"fillServicePreset('Chicken Manure Sack', 8000)\">Manure Sack (8k)</button>";
  } else if (businessType === "MOMO_AGENT") {
    navSales.innerText = "Transactions";
    navStock.innerText = "Float & Cash";
    titleSales.innerText = "Mobile Money & Agent Ledger";
    titleStock.innerText = "Agent Float & Cash Balances";
    tabBatch.classList.add("hidden");
    stdStats.classList.add("hidden");
    agentStats.classList.remove("hidden");
    stdForm.classList.add("hidden");
    agentForm.classList.remove("hidden");
    stdStockMgr.classList.add("hidden");
    agentFloatMgr.classList.remove("hidden");

    document.getElementById("inputAgentCash").value = agentBalances.cash || 0;
    document.getElementById("inputAgentMtn").value = agentBalances.mtn || 0;
    document.getElementById("inputAgentAirtel").value = agentBalances.airtel || 0;
    document.getElementById("inputAgentBank").value = agentBalances.bank || 0;
  } else if (businessType === "SERVICE") {
    navSales.innerText = currentLang === "LUG" ? "Emirimu" : "Services";
    titleSales.innerText = "Daily Services / Menu & Cash Drawer";
    btnSaveSale.innerText = "Save Service / Order";
    tabStock.classList.add("hidden");
    tabBatch.classList.add("hidden");
    stockPicker.classList.add("hidden");
    servicePresets.classList.remove("hidden");
    serviceStaff.classList.remove("hidden");
    qtyPortionWrap.classList.add("hidden");
    costWrap.classList.add("hidden");
    shelfRow.classList.add("hidden");

    document.getElementById("servicePresetButtons").innerHTML =
      "<button type='button' class='portion-btn' onclick=\"fillServicePreset('Haircut / Trim', 10000)\">Haircut (10k)</button>" +
      "<button type='button' class='portion-btn' onclick=\"fillServicePreset('Braiding / Styling', 25000)\">Braiding (25k)</button>" +
      "<button type='button' class='portion-btn' onclick=\"fillServicePreset('Meal / Plate', 8000)\">Meal / Plate (8k)</button>" +
      "<button type='button' class='portion-btn' onclick=\"fillServicePreset('Car Wash', 15000)\">Car Wash (15k)</button>";
  } else if (businessType === "HARDWARE") {
    navDebt.innerText = currentLang === "LUG" ? "Amabanja" : "Builder Credit";
    titleDebt.innerText = "Builder & Contractor Credit Ledger";
    portionRow.innerHTML =
      "<button type='button' class='portion-btn' onclick='setQuickPortion(1)'>" + d.portionFull + "</button>" +
      "<button type='button' class='portion-btn' onclick='setQuickPortion(0.5)'>" + d.portionHalf + "</button>" +
      "<button type='button' class='portion-btn' onclick='setQuickPortion(0.25)'>" + d.portionQuarter + "</button>" +
      "<button type='button' class='portion-btn' onclick='setQuickPortion(10)'>10 Units</button>";
  } else {
    portionRow.innerHTML =
      "<button type='button' class='portion-btn' onclick='setQuickPortion(1)'>" + d.portionFull + "</button>" +
      "<button type='button' class='portion-btn' onclick='setQuickPortion(0.5)'>" + d.portionHalf + "</button>" +
      "<button type='button' class='portion-btn' onclick='setQuickPortion(0.25)'>" + d.portionQuarter + "</button>" +
      "<button type='button' class='portion-btn' onclick='setQuickPortion(2)'>" + d.portionTwo + "</button>";
  }
}
function applyLanguage() {
  let d = LANG_DICT[currentLang] || LANG_DICT.EN;
  let map = {
    langToggleBtn: d.langBtn,
    lblWelcomeTitle: d.welcomeTitle,
    lblWelcomeDesc: d.welcomeDesc,
    lblRegType: d.regType,
    lblRegName: d.regName,
    lblRegPhone: d.regPhone,
    lblRegShop: d.regShop,
    btnStartApp: d.startApp,
    btnRestoreWelcome: d.restoreWelcome,
    navTxtSales: d.navSales,
    navTxtStock: d.navStock,
    navTxtBatch: d.navBatch,
    navTxtDebt: d.navDebt,
    navTxtExpenses: d.navExpenses,
    titlePageSales: d.titleSales,
    lblCashDrawer: d.cashDrawer,
    lblTotalSales: d.totalSales,
    lblShelfSales: d.shelfSales,
    lblNetProfit: d.netProfit,
    lblPickStock: d.pickStock,
    lblItemName: d.itemName,
    lblQtySold: d.qtySold,
    lblSellPrice: d.sellPrice,
    lblCostPrice: d.costPrice,
    lblPayMethod: d.payMethod,
    btnSaveSale: d.saveSale,
    thSaleItem: d.thItem,
    thSaleQty: d.thQty,
    thSalePay: d.thPay,
    thSaleAmt: d.thAmt,
    thSaleVoid: d.thVoid,
    btnToggleProfit: d.toggleProfit,
    titlePageStock: d.titleStock,
    lblStockCount: d.stockCount,
    lblStockVal: d.stockVal,
    lblBulkClass: d.bulkClass,
    lblBulkName: d.bulkName,
    lblBulkQty: d.bulkQty,
    lblBulkCost: d.bulkCost,
    lblBulkPrice: d.bulkPrice,
    btnAddStock: d.addStock,
    lblSearchStock: d.searchStock,
    titlePageBatch: d.titleBatch,
    btnStartBatch: d.startBatch,
    titlePageDebt: d.titleDebt,
    lblTotalDebt: d.totalDebt,
    lblDebtCount: d.debtCount,
    lblDebtorName: d.debtorName,
    lblDebtorPhone: d.debtorPhone,
    lblDebtItem: d.debtItem,
    lblDebtAmt: d.debtAmt,
    btnAddDebt: d.addDebt,
    titlePageExp: d.titleExp,
    lblExpTotal: d.expTotal,
    lblLogExp: d.logExp,
    btnAddExp: d.addExp
  };
  for (let id in map) {
    let el = document.getElementById(id);
    if (el) {
      el.innerText = map[id];
    }
  }
  applyBusinessTypeUI();
  updateSpotlightCoach();
}

function toggleLanguage() {
  currentLang = currentLang === "EN" ? "LUG" : "EN";
  localStorage.setItem("dukabookLang", currentLang);
  applyLanguage();
}

function applyBusinessBranding() {
  let displayTitle = businessName !== "" ? businessName : "DukaBook Co-Manager";
  document.getElementById("appHeaderTitle").innerText = displayTitle;
  document.getElementById("repShopHeader").innerText = displayTitle + " — CLOSING REPORT";
  document.title = displayTitle + " — DukaBook";
  let verEl = document.getElementById("footerAppVersion");
  if (verEl) verEl.innerText = APP_VERSION;
}

function checkOnboardingStatus() {
  if (ownerName === "" || ownerPhone === "" || businessName === "") {
    document.getElementById("onboardingGate").classList.remove("hidden");
    document.getElementById("mainAppContainer").classList.add("hidden");
  } else {
    document.getElementById("onboardingGate").classList.add("hidden");
    document.getElementById("mainAppContainer").classList.remove("hidden");
    document.getElementById("ownerNameInput").value = ownerName;
    document.getElementById("shopNameInput").value = businessName;
    document.getElementById("ownerPhoneInput").value = ownerPhone;
    document.getElementById("settingsBusinessType").value = businessType;
    updateSpotlightCoach();
    if (businessType === "WORKSHOP") {
      openPage("BATCH");
    }
  }
}

function completeRegistration() {
  let rType = document.getElementById("regBusinessType").value;
  let rName = document.getElementById("regOwnerName").value.trim();
  let rPhone = document.getElementById("regOwnerPhone").value.trim();
  let rShop = document.getElementById("regShopName").value.trim();
  if (rName !== "" && rPhone !== "" && rShop !== "") {
    businessType = rType;
    ownerName = rName;
    ownerPhone = rPhone;
    businessName = rShop;
    tourStep = 1;
    tourDismissed = false;
    localStorage.setItem("shopBusinessType", businessType);
    localStorage.setItem("shopOwnerName", ownerName);
    localStorage.setItem("shopOwnerPhone", ownerPhone);
    localStorage.setItem("shopBusinessName", businessName);
    localStorage.setItem("dukabookTourStep", "1");
    localStorage.setItem("dukabookTourDismissed", "false");
    applyBusinessBranding();
    applyBusinessTypeUI();
    checkOnboardingStatus();
    markDataChanged();
    updateStockAlertBanner();
  } else {
    alert("Please enter your Full Name, Phone Number, and Business Name to continue.");
  }
}
function updateSyncBadge(isSynced) {
  let badge = document.getElementById("syncStatusBadge");
  if (badge) {
    if (isSynced) {
      badge.className = "sync-pill sync-online";
      badge.innerText = "Cloud Synced";
    } else {
      badge.className = "sync-pill";
      badge.innerText = navigator.onLine ? "Syncing..." : "Offline (Saved on Phone)";
    }
  }
}

function markDataChanged() {
  hasPendingSync = true;
  localStorage.setItem("dukabookPendingSync", "true");
  updateSyncBadge(false);
  if (navigator.onLine) {
    triggerCloudBackup(false);
  }
}

function triggerCloudBackup(isManual) {
  if (ownerPhone !== "" && businessName !== "") {
    let fullSnapshot = JSON.stringify({
      ownerName: ownerName,
      businessName: businessName,
      businessType: businessType,
      ownerPhone: ownerPhone,
      sales: sales,
      debts: debts,
      stocks: stocks,
      expenses: expenses,
      batches: batches,
      agentBalances: agentBalances,
      poultryFlocks: poultryFlocks,
      poultryEggsCollected: poultryEggsCollected,
      poultryFeedBagsUsed: poultryFeedBagsUsed,
      monthlyArchive: monthlyArchive,
      templates: templates
    });
    fetch(API_BASE + "/register-shop", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ownerName: ownerName,
        businessName: businessName,
        ownerPhone: ownerPhone,
        appVersion: APP_VERSION,
        lastActive: getCurrentDateTime(),
        fullBackupJson: fullSnapshot
      })
    })
    .then(function(res) {
      if (res.ok) {
        hasPendingSync = false;
        localStorage.setItem("dukabookPendingSync", "false");
        updateSyncBadge(true);
        if (isManual) {
          alert("Cloud backup uploaded successfully!");
        }
      }
    })
    .catch(function() {
      updateSyncBadge(false);
      if (isManual) {
        alert("No internet connection. Data is safely saved on your phone and will sync later.");
      }
    });
  }
}

function updateClock() {
  checkAutomaticNewDay();
  let stamp = getCurrentDateTime();
  document.getElementById("liveDateTime").innerText = stamp;
  document.getElementById("reportDateLabel").innerText = stamp;
  document.getElementById("repOpeningTime").innerText = dayOpeningStamp;
}

function openPage(pageName) {
  document.getElementById("pageSales").classList.add("hidden");
  document.getElementById("pageStock").classList.add("hidden");
  document.getElementById("pageBatch").classList.add("hidden");
  document.getElementById("pageDebt").classList.add("hidden");
  document.getElementById("pageExpenses").classList.add("hidden");

  document.getElementById("tabSales").classList.remove("nav-active");
  document.getElementById("tabStock").classList.remove("nav-active");
  document.getElementById("tabBatch").classList.remove("nav-active");
  document.getElementById("tabDebt").classList.remove("nav-active");
  document.getElementById("tabExpenses").classList.remove("nav-active");

  if (pageName === "SALES") {
    document.getElementById("pageSales").classList.remove("hidden");
    document.getElementById("tabSales").classList.add("nav-active");
  } else if (pageName === "STOCK") {
    document.getElementById("pageStock").classList.remove("hidden");
    document.getElementById("tabStock").classList.add("nav-active");
    if (businessType === "POULTRY") renderPoultryFlocks();
  } else if (pageName === "BATCH") {
    document.getElementById("pageBatch").classList.remove("hidden");
    document.getElementById("tabBatch").classList.add("nav-active");
    if (businessType === "POULTRY") renderPoultryVaccines();
  } else if (pageName === "DEBTS") {
    document.getElementById("pageDebt").classList.remove("hidden");
    document.getElementById("tabDebt").classList.add("nav-active");
  } else {
    document.getElementById("pageExpenses").classList.remove("hidden");
    document.getElementById("tabExpenses").classList.add("nav-active");
    if (tourStep === 3) dismissSpotlightTour();
    updateReportsScreen();
  }
}

function calculateTotals() {
  cashSalesTotal = 0;
  mtnSalesTotal = 0;
  airtelSalesTotal = 0;
  cardSalesTotal = 0;
  let grossProfit = 0;
  expensesGrandTotal = 0;
  totalExpectedStockSales = 0;
  totalMabanjaOwed = 0;

  agentDepositsTotal = 0;
  agentWithdrawsTotal = 0;
  agentGrossCommission = 0;

  for (let j = 0; j < expenses.length; j++) {
    expensesGrandTotal = expensesGrandTotal + expenses[j].amount;
  }

  for (let i = 0; i < sales.length; i++) {
    let s = sales[i];
    if (s.isAgentTx) {
      agentGrossCommission = agentGrossCommission + (s.commission || 0);
      if (s.txType === "WITHDRAW") {
        agentWithdrawsTotal = agentWithdrawsTotal + s.amount;
      } else {
        agentDepositsTotal = agentDepositsTotal + s.amount;
      }
    } else {
      if (s.method === "CASH") {
        cashSalesTotal = cashSalesTotal + s.amount;
      } else if (s.method === "MTN" || s.method === "MOMO") {
        mtnSalesTotal = mtnSalesTotal + s.amount;
      } else if (s.method === "AIRTEL") {
        airtelSalesTotal = airtelSalesTotal + s.amount;
      } else if (s.method === "CARD") {
        cardSalesTotal = cardSalesTotal + s.amount;
      } else {
        mtnSalesTotal = mtnSalesTotal + s.amount;
      }
      grossProfit = grossProfit + (s.amount - (s.cost || 0));
    }
  }

  for (let k = 0; k < stocks.length; k++) {
    totalExpectedStockSales = totalExpectedStockSales + Math.round(stocks[k].qty * stocks[k].price);
  }

  for (let m = 0; m < debts.length; m++) {
    totalMabanjaOwed = totalMabanjaOwed + debts[m].amount;
  }

  allSalesTotal = cashSalesTotal + mtnSalesTotal + airtelSalesTotal + cardSalesTotal;
  if (businessType === "MOMO_AGENT") {
    drawerCashExpected = (agentBalances.cash || 0) - expensesGrandTotal;
    trueNetProfit = agentGrossCommission - expensesGrandTotal;
  } else {
    drawerCashExpected = cashSalesTotal - expensesGrandTotal;
    trueNetProfit = grossProfit - expensesGrandTotal;
  }
}
function getFlockAgeDays(startDateStr) {
  if (!startDateStr) return 0;
  let startMs = new Date(startDateStr).getTime();
  let diffDays = Math.floor((Date.now() - startMs) / 86400000);
  return diffDays >= 0 ? diffDays : 0;
}

function getPoultrySummaryStats() {
  let totalAlive = 0;
  let totalStart = 0;
  let totalDead = 0;
  let totalFeedCost = 0;
  for (let i = 0; i < poultryFlocks.length; i++) {
    let f = poultryFlocks[i];
    totalAlive += (f.aliveQty || 0);
    totalStart += (f.startQty || 0);
    totalDead += (f.deadQty || 0);
    totalFeedCost += (f.feedCost || 0) + (f.medCost || 0);
  }
  let mortRate = totalStart > 0 ? ((totalDead / totalStart) * 100).toFixed(1) : "0.0";
  return { totalAlive: totalAlive, totalStart: totalStart, totalDead: totalDead, mortRate: mortRate, totalFeedCost: totalFeedCost };
}

function addPoultryFlock() {
  let fName = document.getElementById("poultryFlockName").value.trim();
  let fType = document.getElementById("poultryBirdType").value;
  let fQty = parseInt(document.getElementById("poultryStartQty").value);
  let fCost = parseInt(document.getElementById("poultryChickCost").value) || 0;
  let fDate = document.getElementById("poultryStartDate").value || new Date().toISOString().split("T")[0];

  if (fName !== "" && !isNaN(fQty) && fQty > 0) {
    poultryFlocks.unshift({
      id: Date.now(),
      name: fName,
      birdType: fType,
      startQty: fQty,
      aliveQty: fQty,
      deadQty: 0,
      chickCost: fCost,
      feedCost: 0,
      medCost: 0,
      startDate: fDate,
      doneVaccines: []
    });
    localStorage.setItem("shopPoultryFlocks", JSON.stringify(poultryFlocks));
    markDataChanged();
    document.getElementById("poultryFlockName").value = "";
    document.getElementById("poultryStartQty").value = "";
    document.getElementById("poultryChickCost").value = "";
    advanceTourTo(2);
    renderPoultryFlocks();
    updateSalesScreen();
  } else {
    alert("Please enter Flock Name and Number of Chicks.");
  }
}

function logFlockMortality(idx) {
  let deadNum = parseInt(prompt("How many birds died today in '" + poultryFlocks[idx].name + "'?"));
  if (!isNaN(deadNum) && deadNum > 0) {
    poultryFlocks[idx].deadQty = (poultryFlocks[idx].deadQty || 0) + deadNum;
    poultryFlocks[idx].aliveQty = Math.max(0, (poultryFlocks[idx].aliveQty || 0) - deadNum);
    localStorage.setItem("shopPoultryFlocks", JSON.stringify(poultryFlocks));
    markDataChanged();
    renderPoultryFlocks();
    updateSalesScreen();
  }
}

function logFlockFeed(idx) {
  let bags = parseFloat(prompt("How many bags of feed were used today? (e.g. 1 or 0.5)"));
  let cost = parseInt(prompt("Total cost of this feed in UGX (enter 0 if already paid earlier):")) || 0;
  if (!isNaN(bags) && bags > 0) {
    poultryFeedBagsUsed = Math.round((poultryFeedBagsUsed + bags) * 100) / 100;
    poultryFlocks[idx].feedCost = (poultryFlocks[idx].feedCost || 0) + cost;
    localStorage.setItem("shopPoultryFeedBagsUsed", String(poultryFeedBagsUsed));
    localStorage.setItem("shopPoultryFlocks", JSON.stringify(poultryFlocks));
    if (cost > 0) {
      expenses.unshift({ reason: "Poultry Feed (" + bags + " bags - " + poultryFlocks[idx].name + ")", amount: cost, time: getCurrentDateTime() });
      localStorage.setItem("shopExpenses", JSON.stringify(expenses));
    }
    markDataChanged();
    renderPoultryFlocks();
    updateSalesScreen();
  }
}

function logDailyEggCollection() {
  let trays = parseInt(document.getElementById("poultryEggsInput").value);
  if (!isNaN(trays) && trays > 0) {
    poultryEggsCollected += trays;
    localStorage.setItem("shopPoultryEggsCollected", String(poultryEggsCollected));
    finishSavingStockItem("Eggs & Trays", "Tray of Fresh Eggs (30 Eggs)", trays, 9500, 12000, "Tray", "");
    document.getElementById("poultryEggsInput").value = "";
    updateSalesScreen();
  } else {
    alert("Enter number of egg trays collected.");
  }
}

function renderPoultryFlocks() {
  let container = document.getElementById("poultryFlockList");
  if (!container) return;
  let html = "";
  for (let i = 0; i < poultryFlocks.length; i++) {
    let f = poultryFlocks[i];
    let ageDays = getFlockAgeDays(f.startDate);
    let ageWeeks = Math.floor(ageDays / 7);
    let totalSpent = (f.chickCost || 0) + (f.feedCost || 0) + (f.medCost || 0);
    html += "<div class='form-section' style='border-left:4px solid #15803d;'>";
    html += "<span class='badge'>" + f.birdType + " • Week " + ageWeeks + " (Day " + ageDays + ")</span><br>";
    html += "<strong>" + f.name + "</strong><br>";
    html += "<span style='font-size:12px;'>Alive: <strong>" + f.aliveQty + "</strong> / " + f.startQty + " | Dead: <span class='low-text'>" + f.deadQty + "</span></span><br>";
    html += "<small>Total Flock Investment: " + totalSpent.toLocaleString() + " UGX</small><br>";
    html += "<button class='mini-btn' style='margin-top:6px;' onclick='logFlockFeed(" + i + ")'>+ Log Feed</button> ";
    html += "<button class='mini-btn bg-red' style='margin-top:6px;' onclick='logFlockMortality(" + i + ")'>- Record Mortality</button>";
    html += "</div>";
  }
  container.innerHTML = html !== "" ? html : "<p style='font-size:12px; color:#64748b;'>No flocks added yet. Add your Broiler, Layer, or Kroiler batch above!</p>";
}

const UGANDA_VACCINE_PLAN = [
  { day: 1, title: "Day 1: Marek's & Infectious Bronchitis (Hatchery)" },
  { day: 7, title: "Day 7: Newcastle Disease (Lasota / Hitchner B1)" },
  { day: 14, title: "Day 14: Gumboro (IBD — 1st Dose in Drinking Water)" },
  { day: 21, title: "Day 21 (Week 3): Newcastle & Gumboro Booster" },
  { day: 42, title: "Week 6: Fowl Pox (Wing Web) & Deworming (Layers/Kroilers)" },
  { day: 56, title: "Week 8: Fowl Typhoid Injection (Layers/Kroilers)" }
];

function toggleFlockVaccine(flockIdx, vacTitle) {
  let f = poultryFlocks[flockIdx];
  if (!f.doneVaccines) f.doneVaccines = [];
  let pos = f.doneVaccines.indexOf(vacTitle);
  if (pos === -1) {
    f.doneVaccines.push(vacTitle);
    let medCost = parseInt(prompt("Vaccine marked DONE! Enter vaccine/medicine cost in UGX (or 0):")) || 0;
    if (medCost > 0) {
      f.medCost = (f.medCost || 0) + medCost;
      expenses.unshift({ reason: "Poultry Vaccine: " + vacTitle, amount: medCost, time: getCurrentDateTime() });
      localStorage.setItem("shopExpenses", JSON.stringify(expenses));
    }
  } else {
    f.doneVaccines.splice(pos, 1);
  }
  localStorage.setItem("shopPoultryFlocks", JSON.stringify(poultryFlocks));
  markDataChanged();
  renderPoultryVaccines();
  updateSalesScreen();
}

function renderPoultryVaccines() {
  let container = document.getElementById("poultryVaccineList");
  if (!container) return;
  let html = "";
  for (let i = 0; i < poultryFlocks.length; i++) {
    let f = poultryFlocks[i];
    let ageDays = getFlockAgeDays(f.startDate);
    html += "<div class='form-section' style='border-left:4px solid #1e3a8a;'>";
    html += "<strong>" + f.name + " (Current Age: Day " + ageDays + ")</strong>";
    for (let v = 0; v < UGANDA_VACCINE_PLAN.length; v++) {
      let vac = UGANDA_VACCINE_PLAN[v];
      let isDone = (f.doneVaccines || []).indexOf(vac.title) !== -1;
      let statusBadge = isDone ? "<span class='step-pill step-done'>DONE</span>" : (ageDays >= vac.day ? "<span class='alert-banner' style='padding:2px 6px;'>DUE NOW</span>" : "<span class='step-pill'>Upcoming</span>");
      html += "<div style='padding:6px 0; border-bottom:1px solid #e2e8f0; font-size:12px;'>";
      html += statusBadge + " " + vac.title + " ";
      html += "<button class='mini-btn' onclick=\"toggleFlockVaccine(" + i + ", '" + vac.title.replace(/'/g, "") + "')\">" + (isDone ? "Undo" : "Mark Done") + "</button>";
      html += "</div>";
    }
    html += "</div>";
  }
  container.innerHTML = html !== "" ? html : "<p style='font-size:12px; color:#64748b;'>Add a flock in <strong>Flock & Feed</strong> first to generate its automatic vaccination timetable.</p>";
}
function updateStockAlertBanner() {
  let alertBox = document.getElementById("stockAlertBox");
  if (businessType === "POULTRY") {
    let pStats = getPoultrySummaryStats();
    alertBox.className = "alert-ok";
    alertBox.innerHTML = "Poultry Farm: <strong>" + pStats.totalAlive + " Live Birds</strong> (" + pStats.mortRate + "% mortality) | Eggs Collected Today: " + poultryEggsCollected + " Trays.";
  } else if (businessType === "MOMO_AGENT") {
    let totalAllFloats = (agentBalances.mtn || 0) + (agentBalances.airtel || 0) + (agentBalances.bank || 0);
    alertBox.className = "alert-ok";
    alertBox.innerHTML = "Agent Status: " + drawerCashExpected.toLocaleString() + " UGX Cash in Hand | " + totalAllFloats.toLocaleString() + " UGX Total E-Float.";
  } else if (businessType === "SERVICE") {
    alertBox.className = "alert-ok";
    alertBox.innerHTML = businessName + " — " + sales.length + " services/orders recorded today (" + allSalesTotal.toLocaleString() + " UGX).";
  } else {
    let lowList = [];
    for (let i = 0; i < stocks.length; i++) {
      if (stocks[i].qty <= 3) {
        let uLabel = stocks[i].unit || "units";
        lowList.push(stocks[i].name + " (" + stocks[i].qty + " " + uLabel + " left)");
      }
    }
    if (lowList.length > 0) {
      alertBox.className = "alert-banner";
      alertBox.innerHTML = "LOW STOCK ALERT: " + lowList.join(", ") + " — Restock soon!";
    } else if (stocks.length === 0) {
      alertBox.className = "alert-ok";
      alertBox.innerHTML = "Welcome " + ownerName + "! Tap Stock to add items or load sample starter items.";
    } else {
      alertBox.className = "alert-ok";
      alertBox.innerHTML = "All " + stocks.length + " items are well stocked (" + totalExpectedStockSales.toLocaleString() + " UGX on shelf).";
    }
  }
}

function selectAgentTxType(txCode) {
  document.getElementById("agentTxType").value = txCode;
  document.getElementById("txOptDEPOSIT").classList.remove("pay-selected");
  document.getElementById("txOptWITHDRAW").classList.remove("pay-selected");
  document.getElementById("txOptAIRTIME").classList.remove("pay-selected");
  document.getElementById("txOptUTILITY").classList.remove("pay-selected");
  document.getElementById("txOpt" + txCode).classList.add("pay-selected");
}

function saveAgentBalances() {
  agentBalances.cash = parseInt(document.getElementById("inputAgentCash").value) || 0;
  agentBalances.mtn = parseInt(document.getElementById("inputAgentMtn").value) || 0;
  agentBalances.airtel = parseInt(document.getElementById("inputAgentAirtel").value) || 0;
  agentBalances.bank = parseInt(document.getElementById("inputAgentBank").value) || 0;
  localStorage.setItem("shopAgentBalances", JSON.stringify(agentBalances));
  markDataChanged();
  advanceTourTo(2);
  updateSalesScreen();
  alert("Opening Cash & E-Float balances saved!");
}

function recordAgentTransaction() {
  let txType = document.getElementById("agentTxType").value;
  let netCode = document.getElementById("agentNetwork").value;
  let custRef = document.getElementById("agentCustomerRef").value.trim() || "Walk-in Customer";
  let txAmt = parseInt(document.getElementById("agentTxAmount").value);
  let commAmt = parseInt(document.getElementById("agentTxCommission").value) || 0;

  if (!isNaN(txAmt) && txAmt > 0) {
    if (txType === "WITHDRAW") {
      agentBalances.cash = (agentBalances.cash || 0) - txAmt;
      if (netCode === "MTN") agentBalances.mtn = (agentBalances.mtn || 0) + txAmt;
      if (netCode === "AIRTEL") agentBalances.airtel = (agentBalances.airtel || 0) + txAmt;
      if (netCode === "BANK") agentBalances.bank = (agentBalances.bank || 0) + txAmt;
    } else {
      agentBalances.cash = (agentBalances.cash || 0) + txAmt;
      if (netCode === "MTN") agentBalances.mtn = (agentBalances.mtn || 0) - txAmt;
      if (netCode === "AIRTEL") agentBalances.airtel = (agentBalances.airtel || 0) - txAmt;
      if (netCode === "BANK") agentBalances.bank = (agentBalances.bank || 0) - txAmt;
    }

    localStorage.setItem("shopAgentBalances", JSON.stringify(agentBalances));

    sales.unshift({
      isAgentTx: true,
      txType: txType,
      network: netCode,
      name: txType + " (" + custRef + ")",
      category: netCode + " " + txType,
      qty: 1,
      amount: txAmt,
      commission: commAmt,
      method: netCode,
      recordedAt: getCurrentDateTime()
    });

    localStorage.setItem("shopSales", JSON.stringify(sales));
    markDataChanged();
    advanceTourTo(3);

    document.getElementById("agentCustomerRef").value = "";
    document.getElementById("agentTxAmount").value = "";
    document.getElementById("agentTxCommission").value = "";
    updateSalesScreen();
  } else {
    alert("Please enter a valid transaction amount.");
  }
}

function fillServicePreset(serviceTitle, defaultPrice) {
  document.getElementById("itemName").value = serviceTitle;
  document.getElementById("itemAmount").value = defaultPrice;
  matchTypedSaleItem();
}
function normalizeItemKey(rawText) {
  return rawText.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function populateSaleStockDropdown() {
  let selectBox = document.getElementById("saleStockSelect");
  let saleDatalist = document.getElementById("saleStockSuggestions");
  let stockDatalist = document.getElementById("existingStockDatalist");

  let html = "<option value='CUSTOM'>-- Or Type Item Name Below (Auto-Matches Stock) --</option>";
  let listOptions = "";

  for (let i = 0; i < stocks.length; i++) {
    let s = stocks[i];
    let uLabel = s.unit || "units";
    html += "<option value='" + i + "'>" + s.name + " (" + s.qty + " " + uLabel + " left @ " + s.price.toLocaleString() + " UGX/" + uLabel + ")</option>";
    listOptions += "<option value='" + s.name + "'>";
  }
  selectBox.innerHTML = html;
  if (saleDatalist) saleDatalist.innerHTML = listOptions;
  if (stockDatalist) stockDatalist.innerHTML = listOptions;
}

function showStockPreviewCard(item) {
  let previewBox = document.getElementById("saleItemPreviewBox");
  let previewImg = document.getElementById("saleItemPreviewImg");
  let previewTxt = document.getElementById("saleItemPreviewText");
  let uLabel = item.unit || "unit";

  if (item.photo && item.photo !== "") {
    previewImg.src = item.photo;
    previewImg.classList.remove("hidden");
  } else {
    previewImg.classList.add("hidden");
  }
  previewTxt.innerText = item.name + " — " + item.price.toLocaleString() + " UGX per 1 " + uLabel + " (" + item.qty + " " + uLabel + " left)";
  previewBox.classList.remove("hidden");
}

function autoFillSaleItem() {
  let selectedIdx = document.getElementById("saleStockSelect").value;
  let qtyVal = parseFloat(document.getElementById("saleQty").value) || 1;
  let previewBox = document.getElementById("saleItemPreviewBox");

  if (selectedIdx !== "CUSTOM") {
    let item = stocks[parseInt(selectedIdx)];
    document.getElementById("itemName").value = item.name;
    document.getElementById("itemAmount").value = Math.round(item.price * qtyVal);
    document.getElementById("itemCost").value = Math.round((item.cost || 0) * qtyVal);
    showStockPreviewCard(item);
  } else {
    document.getElementById("itemName").value = "";
    document.getElementById("itemAmount").value = "";
    document.getElementById("itemCost").value = "";
    previewBox.classList.add("hidden");
  }
}

function matchTypedSaleItem() {
  if (businessType !== "SERVICE") {
    let typedVal = document.getElementById("itemName").value.trim();
    let cleanTyped = normalizeItemKey(typedVal);
    let qtyVal = parseFloat(document.getElementById("saleQty").value) || 1;
    let matchedIndex = -1;

    if (cleanTyped.length >= 2) {
      for (let i = 0; i < stocks.length; i++) {
        let cleanStockName = normalizeItemKey(stocks[i].name);
        if (cleanStockName === cleanTyped || cleanStockName.indexOf(cleanTyped) === 0) {
          if (matchedIndex === -1) {
            matchedIndex = i;
          }
        }
      }
    }

    if (matchedIndex !== -1) {
      let item = stocks[matchedIndex];
      document.getElementById("saleStockSelect").value = String(matchedIndex);
      document.getElementById("itemAmount").value = Math.round(item.price * qtyVal);
      document.getElementById("itemCost").value = Math.round((item.cost || 0) * qtyVal);
      showStockPreviewCard(item);
    } else {
      document.getElementById("saleStockSelect").value = "CUSTOM";
      document.getElementById("saleItemPreviewBox").classList.add("hidden");
    }
  }
}

function selectPaymentMethod(methodCode) {
  document.getElementById("payMethod").value = methodCode;
  document.getElementById("payOptCASH").classList.remove("pay-selected");
  document.getElementById("payOptMTN").classList.remove("pay-selected");
  document.getElementById("payOptAIRTEL").classList.remove("pay-selected");
  document.getElementById("payOptCARD").classList.remove("pay-selected");
  document.getElementById("payOpt" + methodCode).classList.add("pay-selected");
}

function setQuickPortion(portionValue) {
  document.getElementById("saleQty").value = portionValue;
  recalcSalePrice();
}

function recalcSalePrice() {
  let selectedIdx = document.getElementById("saleStockSelect").value;
  let qtyVal = parseFloat(document.getElementById("saleQty").value) || 0;
  if (selectedIdx !== "CUSTOM" && qtyVal > 0) {
    let item = stocks[parseInt(selectedIdx)];
    document.getElementById("itemAmount").value = Math.round(item.price * qtyVal);
    document.getElementById("itemCost").value = Math.round((item.cost || 0) * qtyVal);
  }
}
function recordSale() {
  let selectedIdx = document.getElementById("saleStockSelect").value;
  let itemInput = document.getElementById("itemName").value.trim();
  let staffInput = document.getElementById("serviceStaffName").value.trim();
  let qtySold = parseFloat(document.getElementById("saleQty").value) || 1;
  let amountInput = parseInt(document.getElementById("itemAmount").value);
  let costInput = parseInt(document.getElementById("itemCost").value) || 0;
  let methodInput = document.getElementById("payMethod").value;
  let nowStamp = getCurrentDateTime();

  if (itemInput !== "" && !isNaN(amountInput) && amountInput > 0 && qtySold > 0) {
    let stockIndexNum = -1;
    let itemCategory = businessType === "SERVICE" ? "Services" : (businessType === "POULTRY" ? "Poultry Products" : "General");
    let itemUnit = "";
    let canSave = true;

    if (selectedIdx !== "CUSTOM" && businessType !== "SERVICE") {
      stockIndexNum = parseInt(selectedIdx);
      let chosenStock = stocks[stockIndexNum];
      itemInput = chosenStock.name;
      itemCategory = chosenStock.category || itemCategory;
      itemUnit = chosenStock.unit || "";
      if (chosenStock.qty >= qtySold) {
        chosenStock.qty = Math.round((chosenStock.qty - qtySold) * 100) / 100;
        localStorage.setItem("shopStocks", JSON.stringify(stocks));
      } else {
        alert("Not enough stock! Only " + chosenStock.qty + " " + itemUnit + " left.");
        canSave = false;
      }
    }

    if (canSave) {
      sales.unshift({
        name: itemInput,
        staffName: staffInput,
        category: itemCategory,
        unit: itemUnit,
        qty: qtySold,
        stockIdx: stockIndexNum,
        amount: amountInput,
        cost: costInput,
        method: methodInput,
        recordedAt: nowStamp
      });

      localStorage.setItem("shopSales", JSON.stringify(sales));
      markDataChanged();
      advanceTourTo(3);

      document.getElementById("saleStockSelect").value = "CUSTOM";
      document.getElementById("saleItemPreviewBox").classList.add("hidden");
      document.getElementById("itemName").value = "";
      document.getElementById("serviceStaffName").value = "";
      document.getElementById("saleQty").value = "1";
      document.getElementById("itemAmount").value = "";
      document.getElementById("itemCost").value = "";
      selectPaymentMethod("CASH");

      updateStockScreen();
      updateSalesScreen();
    }
  } else {
    alert("Please enter a valid item/service and price.");
  }
}

function voidSale(index) {
  let s = sales[index];
  let displayTitle = s.name || "Entry";
  let displayQty = s.qty || 1;
  let enteredPin = prompt("Enter 4-Digit Owner PIN to VOID '" + displayTitle + "' (" + s.amount.toLocaleString() + " UGX):");
  if (enteredPin === ownerPin) {
    if (s.isAgentTx) {
      if (s.txType === "WITHDRAW") {
        agentBalances.cash = (agentBalances.cash || 0) + s.amount;
        if (s.network === "MTN") agentBalances.mtn = (agentBalances.mtn || 0) - s.amount;
        if (s.network === "AIRTEL") agentBalances.airtel = (agentBalances.airtel || 0) - s.amount;
        if (s.network === "BANK") agentBalances.bank = (agentBalances.bank || 0) - s.amount;
      } else {
        agentBalances.cash = (agentBalances.cash || 0) - s.amount;
        if (s.network === "MTN") agentBalances.mtn = (agentBalances.mtn || 0) + s.amount;
        if (s.network === "AIRTEL") agentBalances.airtel = (agentBalances.airtel || 0) + s.amount;
        if (s.network === "BANK") agentBalances.bank = (agentBalances.bank || 0) + s.amount;
      }
      localStorage.setItem("shopAgentBalances", JSON.stringify(agentBalances));
    } else if (s.stockIdx !== undefined && s.stockIdx >= 0 && stocks[s.stockIdx]) {
      stocks[s.stockIdx].qty = Math.round((stocks[s.stockIdx].qty + displayQty) * 100) / 100;
      localStorage.setItem("shopStocks", JSON.stringify(stocks));
    }
    sales.splice(index, 1);
    localStorage.setItem("shopSales", JSON.stringify(sales));
    markDataChanged();
    updateStockScreen();
    updateSalesScreen();
  } else {
    alert("Access Denied: Only the Owner can void an entry.");
  }
}

function toggleProfitView() {
  if (showProfit) {
    showProfit = false;
    updateSalesScreen();
  } else {
    let enteredPin = prompt("Enter 4-Digit Owner PIN to view Net Profit / Commission:");
    if (enteredPin === ownerPin) {
      showProfit = true;
      updateSalesScreen();
    } else {
      alert("Wrong PIN.");
    }
  }
}

function formatPaymentBadge(methodCode) {
  if (methodCode === "MTN" || methodCode === "MOMO") {
    return "<span class='pay-badge-mtn'>MTN</span>";
  } else if (methodCode === "AIRTEL") {
    return "<span class='pay-badge-airtel'>AIRTEL</span>";
  } else if (methodCode === "CARD" || methodCode === "BANK") {
    return "<span class='pay-badge-card'>BANK/CARD</span>";
  }
  return "<span class='pay-badge-cash'>CASH</span>";
}

function updateSalesScreen() {
  calculateTotals();
  let listHTML = "";

  for (let i = 0; i < sales.length; i++) {
    let current = sales[i];
    let safeName = current.name || "Entry";
    let safeTime = current.recordedAt || "Earlier";

    if (current.isAgentTx) {
      let commLabel = current.commission ? ("Comm: " + current.commission.toLocaleString()) : "No Comm";
      listHTML += "<tr>";
      listHTML += "<td><strong>" + safeName + "</strong><span class='time-tag'>" + safeTime + "</span></td>";
      listHTML += "<td>" + current.txType + "</td>";
      listHTML += "<td>" + formatPaymentBadge(current.network) + "<br><small>" + commLabel + "</small></td>";
      listHTML += "<td>" + current.amount.toLocaleString() + "</td>";
      listHTML += "<td><button class='mini-btn bg-red' onclick='voidSale(" + i + ")'>Void</button></td>";
      listHTML += "</tr>";
    } else {
      let safeQty = current.qty || 1;
      let safeUnit = current.unit || "";
      let staffTag = (current.staffName && current.staffName !== "") ? (" • Staff: " + current.staffName) : "";
      listHTML += "<tr>";
      listHTML += "<td><strong>" + safeName + "</strong><span class='time-tag'>" + safeTime + staffTag + "</span></td>";
      listHTML += "<td>" + safeQty + " " + safeUnit + "</td>";
      listHTML += "<td>" + formatPaymentBadge(current.method) + "</td>";
      listHTML += "<td>" + current.amount.toLocaleString() + "</td>";
      listHTML += "<td><button class='mini-btn bg-red' onclick='voidSale(" + i + ")'>Void</button></td>";
      listHTML += "</tr>";
    }
  }

  document.getElementById("cashTotal").innerText = drawerCashExpected.toLocaleString();
  document.getElementById("mtnTotal").innerText = mtnSalesTotal.toLocaleString();
  document.getElementById("airtelTotal").innerText = airtelSalesTotal.toLocaleString();
  document.getElementById("cardTotal").innerText = cardSalesTotal.toLocaleString();
  document.getElementById("grandTotal").innerText = allSalesTotal.toLocaleString();
  document.getElementById("expectedShelfSales").innerText = totalExpectedStockSales.toLocaleString();

  document.getElementById("agentCashHand").innerText = drawerCashExpected.toLocaleString();
  document.getElementById("agentMtnFloat").innerText = (agentBalances.mtn || 0).toLocaleString();
  document.getElementById("agentAirtelFloat").innerText = (agentBalances.airtel || 0).toLocaleString();
  document.getElementById("agentBankFloat").innerText = (agentBalances.bank || 0).toLocaleString();
  document.getElementById("agentDepositsTotal").innerText = agentDepositsTotal.toLocaleString();
  document.getElementById("agentWithdrawsTotal").innerText = agentWithdrawsTotal.toLocaleString();

  let pStats = getPoultrySummaryStats();
  if (document.getElementById("poultryAliveStat")) {
    document.getElementById("poultryAliveStat").innerText = pStats.totalAlive + " Birds (" + pStats.mortRate + "% mortality)";
    document.getElementById("poultryEggsStat").innerText = poultryEggsCollected + " Trays";
    document.getElementById("poultryFeedStat").innerText = poultryFeedBagsUsed + " Bags";
  }

  if (showProfit) {
    document.getElementById("netProfitDisplay").innerText = trueNetProfit.toLocaleString() + " UGX";
    document.getElementById("netProfitDisplay").className = "profit-text";
    document.getElementById("agentNetCommission").innerText = trueNetProfit.toLocaleString() + " UGX";
    document.getElementById("agentNetCommission").className = "profit-text";
  } else {
    document.getElementById("netProfitDisplay").innerText = "*** Locked (PIN) ***";
    document.getElementById("netProfitDisplay").className = "";
    document.getElementById("agentNetCommission").innerText = "*** Locked (PIN) ***";
    document.getElementById("agentNetCommission").className = "";
  }

  document.getElementById("salesList").innerHTML = listHTML;
  updateStockAlertBanner();
  updateReportsScreen();
}
function findMatchingStockIndex(rawName) {
  let cleanTarget = normalizeItemKey(rawName);
  let foundIndex = -1;
  if (cleanTarget !== "") {
    for (let i = 0; i < stocks.length; i++) {
      if (normalizeItemKey(stocks[i].name) === cleanTarget) {
        foundIndex = i;
      }
    }
  }
  return foundIndex;
}

function checkExistingStockMatch() {
  let typedName = document.getElementById("bulkName").value.trim();
  let hintBox = document.getElementById("duplicateStockHint");
  let matchIdx = findMatchingStockIndex(typedName);

  if (matchIdx !== -1) {
    let existing = stocks[matchIdx];
    let uLabel = existing.unit || "units";
    document.getElementById("bulkClass").value = existing.category || "General";
    document.getElementById("bulkUnit").value = existing.unit || "Piece";
    document.getElementById("bulkCost").value = existing.cost || 0;
    document.getElementById("bulkPrice").value = existing.price || 0;
    hintBox.innerHTML = "Existing item matched: <strong>" + existing.name + "</strong> (" + existing.qty + " " + uLabel + " currently in stock). Saving will add onto this exact item!";
    hintBox.classList.remove("hidden");
  } else {
    hintBox.classList.add("hidden");
  }
}

function finishSavingStockItem(itemClass, itemName, itemQty, itemCost, itemPrice, itemUnit, photoData) {
  let existingIdx = findMatchingStockIndex(itemName);
  let finalDisplayName = itemName;

  if (existingIdx !== -1) {
    finalDisplayName = stocks[existingIdx].name;
    stocks[existingIdx].qty = Math.round((stocks[existingIdx].qty + itemQty) * 100) / 100;
    stocks[existingIdx].cost = itemCost;
    stocks[existingIdx].price = itemPrice;
    stocks[existingIdx].unit = itemUnit;
    stocks[existingIdx].category = itemClass;
    if (photoData !== "") {
      stocks[existingIdx].photo = photoData;
    }
  } else {
    stocks.unshift({
      category: itemClass,
      name: itemName,
      unit: itemUnit,
      qty: itemQty,
      cost: itemCost,
      price: itemPrice,
      photo: photoData
    });
  }

  localStorage.setItem("shopStocks", JSON.stringify(stocks));
  markDataChanged();
  advanceTourTo(2);

  document.getElementById("bulkName").value = "";
  document.getElementById("bulkQty").value = "";
  document.getElementById("bulkCost").value = "";
  document.getElementById("bulkPrice").value = "";
  document.getElementById("bulkPhotoInput").value = "";
  document.getElementById("duplicateStockHint").classList.add("hidden");

  let confirmBanner = document.getElementById("stockAddedConfirm");
  confirmBanner.innerText = "Confirmed: Added " + itemQty + " " + itemUnit + " of '" + finalDisplayName + "' to Stock!";
  confirmBanner.classList.remove("hidden");
  setTimeout(function() {
    confirmBanner.classList.add("hidden");
  }, 6000);

  updateStockScreen();
  updateSalesScreen();
}

function addBulkItem() {
  let itemClass = document.getElementById("bulkClass").value.trim() || "General";
  let itemName = document.getElementById("bulkName").value.trim();
  let itemUnit = document.getElementById("bulkUnit").value;
  let itemQty = parseFloat(document.getElementById("bulkQty").value);
  let itemCost = parseInt(document.getElementById("bulkCost").value) || 0;
  let itemPrice = parseInt(document.getElementById("bulkPrice").value);
  let photoInput = document.getElementById("bulkPhotoInput");

  if (itemName !== "" && !isNaN(itemQty) && itemQty > 0 && !isNaN(itemPrice) && itemPrice > 0) {
    if (photoInput.files && photoInput.files[0]) {
      compressImageFile(photoInput.files[0], function(compressedImg) {
        finishSavingStockItem(itemClass, itemName, itemQty, itemCost, itemPrice, itemUnit, compressedImg);
      });
    } else {
      finishSavingStockItem(itemClass, itemName, itemQty, itemCost, itemPrice, itemUnit, "");
    }
  } else {
    alert("Please enter Item Name, Quantity, and Selling Price.");
  }
}

function restockItem(index) {
  let uLabel = stocks[index].unit || "units";
  let addMore = parseFloat(prompt("How many more " + uLabel + " of '" + stocks[index].name + "' arrived?"));
  if (!isNaN(addMore) && addMore > 0) {
    stocks[index].qty = Math.round((stocks[index].qty + addMore) * 100) / 100;
    localStorage.setItem("shopStocks", JSON.stringify(stocks));
    markDataChanged();
    updateStockScreen();
    updateSalesScreen();
  }
}

function deleteStock(index) {
  let enteredPin = prompt("Enter Owner PIN to delete '" + stocks[index].name + "':");
  if (enteredPin === ownerPin) {
    stocks.splice(index, 1);
    localStorage.setItem("shopStocks", JSON.stringify(stocks));
    markDataChanged();
    updateStockScreen();
    updateSalesScreen();
  }
}

function refreshClassDropdown() {
  let filterSelect = document.getElementById("filterClass");
  let currentSelection = filterSelect.value;
  let uniqueClasses = [];
  for (let i = 0; i < stocks.length; i++) {
    let c = stocks[i].category || "General";
    if (uniqueClasses.indexOf(c) === -1) {
      uniqueClasses.push(c);
    }
  }
  let optionsHTML = "<option value='ALL'>Show All Shop Classes</option>";
  for (let j = 0; j < uniqueClasses.length; j++) {
    let selectedAttr = uniqueClasses[j] === currentSelection ? " selected" : "";
    optionsHTML += "<option value='" + uniqueClasses[j] + "'" + selectedAttr + ">" + uniqueClasses[j] + "</option>";
  }
  filterSelect.innerHTML = optionsHTML;
}

function updateStockScreen() {
  calculateTotals();
  refreshClassDropdown();
  populateSaleStockDropdown();

  let selectedFilter = document.getElementById("filterClass").value;
  let searchText = document.getElementById("searchStockInput").value.toLowerCase();
  let stockHTML = "";

  for (let i = 0; i < stocks.length; i++) {
    let s = stocks[i];
    let itemClass = s.category || "General";
    let itemUnit = s.unit || "units";
    let matchesClass = (selectedFilter === "ALL" || itemClass === selectedFilter);
    let matchesSearch = (s.name.toLowerCase().indexOf(searchText) !== -1 || itemClass.toLowerCase().indexOf(searchText) !== -1);

    if (matchesClass && matchesSearch) {
      let warningClass = s.qty <= 3 ? "low-text" : "";
      let itemExpectedTotal = Math.round(s.qty * s.price);
      let thumbHtml = (s.photo && s.photo !== "") ? "<img src='" + s.photo + "' class='item-thumb' alt='Photo'>" : "";
      stockHTML += "<tr>";
      stockHTML += "<td>" + thumbHtml + "<span class='badge'>" + itemClass + "</span><br><strong>" + s.name + "</strong><br><span class='" + warningClass + "'>" + s.qty + " " + itemUnit + " left</span><br><small>Exp: " + itemExpectedTotal.toLocaleString() + " UGX</small></td>";
      stockHTML += "<td>" + s.price.toLocaleString() + "<br><small>per " + itemUnit + "</small></td>";
      stockHTML += "<td><button class='mini-btn' onclick='restockItem(" + i + ")'>+Add</button> <button class='mini-btn bg-red' onclick='deleteStock(" + i + ")'>Del</button></td>";
      stockHTML += "</tr>";
    }
  }

  document.getElementById("stockCount").innerText = stocks.length;
  document.getElementById("stockExpectedValue").innerText = totalExpectedStockSales.toLocaleString();
  document.getElementById("stockList").innerHTML = stockHTML;

  let emptySampleBox = document.getElementById("emptySampleStarterBox");
  if (emptySampleBox) {
    if (stocks.length === 0) {
      emptySampleBox.classList.remove("hidden");
    } else {
      emptySampleBox.classList.add("hidden");
    }
  }
}
function refreshBatchTemplateDropdown() {
  let sel = document.getElementById("batchTemplateSelect");
  if (sel) {
    let html = "<option value='CUSTOM'>-- Pick Saved Process Template (or Custom) --</option>";
    for (let i = 0; i < templates.length; i++) {
      html += "<option value='" + i + "'>" + templates[i].name + " (" + templates[i].steps.length + " stages)</option>";
    }
    sel.innerHTML = html;
  }
}

function saveProcessTemplate() {
  let tName = document.getElementById("templateName").value.trim();
  let tStepsRaw = document.getElementById("templateSteps").value.trim();
  if (tName !== "" && tStepsRaw !== "") {
    let parts = tStepsRaw.split(",");
    let cleanSteps = [];
    for (let i = 0; i < parts.length; i++) {
      if (parts[i].trim() !== "") {
        cleanSteps.push(parts[i].trim());
      }
    }
    templates.push({ name: tName, steps: cleanSteps });
    localStorage.setItem("shopBatchTemplates", JSON.stringify(templates));
    markDataChanged();
    document.getElementById("templateName").value = "";
    document.getElementById("templateSteps").value = "";
    refreshBatchTemplateDropdown();
    alert("Process template saved!");
  }
}

function startNewBatch() {
  let selIdx = document.getElementById("batchTemplateSelect").value;
  let prodName = document.getElementById("batchProductName").value.trim();
  let targetQty = parseInt(document.getElementById("batchTargetQty").value) || 1;
  if (prodName !== "") {
    let stepList = ["Buy Materials", "Processing", "Packaging"];
    if (selIdx !== "CUSTOM") {
      stepList = templates[parseInt(selIdx)].steps;
    }
    let stageObjs = [];
    for (let i = 0; i < stepList.length; i++) {
      stageObjs.push({ title: stepList[i], cost: 0, done: false, photo: "" });
    }
    batches.unshift({
      product: prodName,
      targetQty: targetQty,
      stages: stageObjs,
      startedAt: getCurrentDateTime()
    });
    localStorage.setItem("shopBatches", JSON.stringify(batches));
    markDataChanged();
    document.getElementById("batchProductName").value = "";
    document.getElementById("batchTargetQty").value = "";
    updateBatchScreen();
  }
}

function updateStageCost(bIdx, sIdx) {
  let amt = parseInt(prompt("Enter cost spent on stage '" + batches[bIdx].stages[sIdx].title + "' (UGX):"));
  if (!isNaN(amt) && amt >= 0) {
    batches[bIdx].stages[sIdx].cost = amt;
    batches[bIdx].stages[sIdx].done = true;
    localStorage.setItem("shopBatches", JSON.stringify(batches));
    markDataChanged();
    updateBatchScreen();
  }
}

function attachStagePhoto(bIdx, sIdx, inputEl) {
  if (inputEl.files && inputEl.files[0]) {
    compressImageFile(inputEl.files[0], function(compressedImg) {
      batches[bIdx].stages[sIdx].photo = compressedImg;
      localStorage.setItem("shopBatches", JSON.stringify(batches));
      markDataChanged();
      updateBatchScreen();
    });
  }
}

function finishBatchToStock(bIdx) {
  let b = batches[bIdx];
  let totalSpent = 0;
  for (let i = 0; i < b.stages.length; i++) {
    totalSpent = totalSpent + (b.stages[i].cost || 0);
  }
  let unitCost = Math.round(totalSpent / b.targetQty);
  let sellPrice = parseInt(prompt("Total spent: " + totalSpent.toLocaleString() + " UGX (" + unitCost.toLocaleString() + " UGX per unit). Enter Selling Price per 1 unit (UGX):"));
  if (!isNaN(sellPrice) && sellPrice > 0) {
    finishSavingStockItem("Manufactured Batch", b.product, b.targetQty, unitCost, sellPrice, "Piece", "");
    batches.splice(bIdx, 1);
    localStorage.setItem("shopBatches", JSON.stringify(batches));
    markDataChanged();
    updateBatchScreen();
  }
}

function updateBatchScreen() {
  refreshBatchTemplateDropdown();
  let container = document.getElementById("batchContainer");
  let html = "";
  for (let b = 0; b < batches.length; b++) {
    let batch = batches[b];
    let totalBatchCost = 0;
    html += "<div class='form-section' style='border-left:4px solid #7c3aed;'>";
    html += "<strong>" + batch.product + " (Target: " + batch.targetQty + " units)</strong><br><small>Started: " + batch.startedAt + "</small>";
    for (let s = 0; s < batch.stages.length; s++) {
      let st = batch.stages[s];
      totalBatchCost = totalBatchCost + (st.cost || 0);
      let stageImg = (st.photo && st.photo !== "") ? "<br><img src='" + st.photo + "' class='item-thumb' style='margin-top:4px;' alt='Stage Photo'>" : "";
      html += "<div style='padding:6px 0; border-bottom:1px solid #e2e8f0; font-size:12px;'>";
      html += "<span>" + (s + 1) + ". " + st.title + " — <strong>" + st.cost.toLocaleString() + " UGX</strong></span> ";
      html += "<button class='mini-btn' onclick='updateStageCost(" + b + "," + s + ")'>Set Cost</button> ";
      html += "<label class='mini-btn' style='background:#e0e7ff; color:#1e3a8a; cursor:pointer;'>Photo<input type='file' accept='image/*' capture='environment' style='display:none;' onchange='attachStagePhoto(" + b + "," + s + ", this)'></label>";
      html += stageImg + "</div>";
    }
    html += "<p style='margin:8px 0;'><strong>Total Stage Spend:</strong> " + totalBatchCost.toLocaleString() + " UGX</p>";
    html += "<button class='btn btn-green' onclick='finishBatchToStock(" + b + ")'>Complete & Move to Stock</button>";
    html += "</div>";
  }
  container.innerHTML = html;
}

function addDebt() {
  let dName = document.getElementById("debtorName").value.trim();
  let dPhone = document.getElementById("debtorPhone").value.trim();
  let dItem = document.getElementById("debtItem").value.trim();
  let dAmt = parseInt(document.getElementById("debtAmount").value);

  if (dName !== "" && !isNaN(dAmt) && dAmt > 0) {
    debts.unshift({
      customer: dName,
      phone: dPhone,
      items: dItem,
      amount: dAmt,
      date: getCurrentDateTime()
    });
    localStorage.setItem("shopDebts", JSON.stringify(debts));
    markDataChanged();
    document.getElementById("debtorName").value = "";
    document.getElementById("debtorPhone").value = "";
    document.getElementById("debtItem").value = "";
    document.getElementById("debtAmount").value = "";
    updateDebtScreen();
  }
}

function payDebt(index) {
  let d = debts[index];
  let paidAmt = parseInt(prompt("Enter amount paid by " + d.customer + " (Owed: " + d.amount.toLocaleString() + " UGX):"));
  if (!isNaN(paidAmt) && paidAmt > 0) {
    sales.unshift({
      name: "Credit Paid: " + d.customer,
      category: "Credit Recovery",
      unit: "",
      qty: 1,
      stockIdx: -1,
      amount: paidAmt,
      cost: 0,
      method: "CASH",
      recordedAt: getCurrentDateTime()
    });
    localStorage.setItem("shopSales", JSON.stringify(sales));

    if (paidAmt >= d.amount) {
      debts.splice(index, 1);
    } else {
      debts[index].amount = d.amount - paidAmt;
    }
    localStorage.setItem("shopDebts", JSON.stringify(debts));
    markDataChanged();
    updateDebtScreen();
    updateSalesScreen();
  }
}

function updateDebtScreen() {
  calculateTotals();
  let html = "";
  for (let i = 0; i < debts.length; i++) {
    let d = debts[i];
    html += "<tr>";
    html += "<td><strong>" + d.customer + "</strong><br><small>" + (d.items || "") + " • " + d.date + "</small></td>";
    html += "<td>" + d.amount.toLocaleString() + "</td>";
    html += "<td><button class='mini-btn' onclick='payDebt(" + i + ")'>Pay</button></td>";
    html += "</tr>";
  }
  document.getElementById("totalDebt").innerText = totalMabanjaOwed.toLocaleString();
  document.getElementById("debtCount").innerText = debts.length;
  document.getElementById("debtList").innerHTML = html;
}

function addExpense() {
  let reason = document.getElementById("expReason").value.trim();
  let amt = parseInt(document.getElementById("expAmount").value);
  if (reason !== "" && !isNaN(amt) && amt > 0) {
    expenses.unshift({ reason: reason, amount: amt, time: getCurrentDateTime() });
    localStorage.setItem("shopExpenses", JSON.stringify(expenses));
    markDataChanged();
    document.getElementById("expReason").value = "";
    document.getElementById("expAmount").value = "";
    updateSalesScreen();
  }
}
function updateReportsScreen() {
  calculateTotals();
  let expHtml = "";
  let repExpLogHtml = "";

  for (let i = 0; i < expenses.length; i++) {
    expHtml += "<tr><td>" + expenses[i].reason + "<span class='time-tag'>" + expenses[i].time + "</span></td><td>" + expenses[i].amount.toLocaleString() + "</td></tr>";
    repExpLogHtml += "<tr>";
    repExpLogHtml += "<td style='border:1px solid #000000; padding:4px;'>" + expenses[i].time + "</td>";
    repExpLogHtml += "<td style='border:1px solid #000000; padding:4px;'>" + expenses[i].reason + "</td>";
    repExpLogHtml += "<td style='border:1px solid #000000; padding:4px; text-align:right; font-weight:bold;'>" + expenses[i].amount.toLocaleString() + "</td>";
    repExpLogHtml += "</tr>";
  }

  document.getElementById("expenseList").innerHTML = expHtml;
  document.getElementById("expenseTotal").innerText = expensesGrandTotal.toLocaleString();
  document.getElementById("repExpenseLogBody").innerHTML = repExpLogHtml !== "" ? repExpLogHtml : "<tr><td colspan='3' style='border:1px solid #000000; padding:4px;'>No expenses logged today.</td></tr>";

  document.getElementById("repOpeningTime").innerText = dayOpeningStamp;
  document.getElementById("reportDateLabel").innerText = getCurrentDateTime();
  document.getElementById("repExpenses").innerText = expensesGrandTotal.toLocaleString();

  let badgeText = "RETAIL SHOP LEDGER";
  if (businessType === "HARDWARE") badgeText = "HARDWARE & AGRO-INPUT LEDGER";
  if (businessType === "MOMO_AGENT") badgeText = "MOBILE MONEY & AGENT BANKING STATEMENT";
  if (businessType === "POULTRY") badgeText = "POULTRY & CHICKEN REARING FARM REPORT";
  if (businessType === "WORKSHOP") badgeText = "WORKSHOP & PRODUCTION LEDGER";
  if (businessType === "SERVICE") badgeText = "SALON, MENU & SERVICES LEDGER";
  document.getElementById("repBusinessTypeBadge").innerText = badgeText;

  let stdSummary = document.getElementById("repStandardSummary");
  let agentSummary = document.getElementById("repAgentSummary");
  let poultryRepBox = document.getElementById("repPoultrySummary");
  let sec2Title = document.getElementById("repSec2Title");
  let sec3Title = document.getElementById("repSec3Title");
  let repShelfRow = document.getElementById("repShelfRow");

  if (poultryRepBox) poultryRepBox.classList.add("hidden");

  if (businessType === "MOMO_AGENT") {
    stdSummary.classList.add("hidden");
    agentSummary.classList.remove("hidden");
    sec2Title.innerText = "2. TRANSACTIONS BY NETWORK & TYPE:";
    sec3Title.innerText = "3. TOP CUSTOMERS / TRANSACTIONS:";

    let netComm = agentGrossCommission - expensesGrandTotal;
    let totalCapital = drawerCashExpected + (agentBalances.mtn || 0) + (agentBalances.airtel || 0) + (agentBalances.bank || 0);

    document.getElementById("repAgentNetComm").innerText = netComm.toLocaleString();
    document.getElementById("repAgentGrossComm").innerText = agentGrossCommission.toLocaleString();
    document.getElementById("repAgentDeposits").innerText = agentDepositsTotal.toLocaleString();
    document.getElementById("repAgentWithdraws").innerText = agentWithdrawsTotal.toLocaleString();
    document.getElementById("repAgentClosingCash").innerText = drawerCashExpected.toLocaleString();
    document.getElementById("repAgentClosingMtn").innerText = (agentBalances.mtn || 0).toLocaleString();
    document.getElementById("repAgentClosingAirtel").innerText = (agentBalances.airtel || 0).toLocaleString();
    document.getElementById("repAgentClosingBank").innerText = (agentBalances.bank || 0).toLocaleString();
    document.getElementById("repAgentTotalCapital").innerText = totalCapital.toLocaleString();
  } else {
    stdSummary.classList.remove("hidden");
    agentSummary.classList.add("hidden");

    if (businessType === "POULTRY") {
      sec2Title.innerText = "2. FARM SALES BY PRODUCT TYPE:";
      sec3Title.innerText = "3. TOP POULTRY & EGG SALES:";
      repShelfRow.classList.remove("hidden");
      if (poultryRepBox) {
        let pStats = getPoultrySummaryStats();
        document.getElementById("repPoultryAlive").innerText = pStats.totalAlive + " Birds (Dead: " + pStats.totalDead + " | Mortality: " + pStats.mortRate + "%)";
        document.getElementById("repPoultryEggs").innerText = poultryEggsCollected + " Trays";
        document.getElementById("repPoultryFeed").innerText = poultryFeedBagsUsed + " Bags (" + pStats.totalFeedCost.toLocaleString() + " UGX total flock feed/meds)";
        poultryRepBox.classList.remove("hidden");
      }
    } else if (businessType === "SERVICE") {
      sec2Title.innerText = "2. REVENUE BY STAFF / ATTENDANT:";
      sec3Title.innerText = "3. MOST POPULAR SERVICES / MENU ITEMS:";
      repShelfRow.classList.add("hidden");
    } else {
      sec2Title.innerText = "2. ITEMS SOLD BY CATEGORY:";
      sec3Title.innerText = "3. BEST-SELLING ITEMS OF THE DAY:";
      repShelfRow.classList.remove("hidden");
    }

    let netSalesAfterExpenses = allSalesTotal - expensesGrandTotal;
    document.getElementById("repNetSalesFirst").innerText = netSalesAfterExpenses.toLocaleString();
    document.getElementById("repTotalSales").innerText = allSalesTotal.toLocaleString();
    document.getElementById("repCashSales").innerText = cashSalesTotal.toLocaleString();
    document.getElementById("repMtnSales").innerText = mtnSalesTotal.toLocaleString();
    document.getElementById("repAirtelSales").innerText = airtelSalesTotal.toLocaleString();
    document.getElementById("repCardSales").innerText = cardSalesTotal.toLocaleString();
    document.getElementById("repDrawerCash").innerText = drawerCashExpected.toLocaleString();
    document.getElementById("repShelfSales").innerText = totalExpectedStockSales.toLocaleString();
    document.getElementById("repMabanja").innerText = totalMabanjaOwed.toLocaleString();

    if (showProfit) {
      document.getElementById("repNetProfit").innerText = trueNetProfit.toLocaleString() + " UGX";
    } else {
      document.getElementById("repNetProfit").innerText = "*** Locked ***";
    }
  }

  let groupTotals = {};
  let itemTotals = {};
  for (let j = 0; j < sales.length; j++) {
    let s = sales[j];
    let groupKey = s.category || "General";
    if (businessType === "SERVICE") {
      groupKey = (s.staffName && s.staffName !== "") ? s.staffName : "Unassigned Staff";
    }
    let prodTitle = s.name || "Quick Entry";
    groupTotals[groupKey] = (groupTotals[groupKey] || 0) + s.amount;
    if (!itemTotals[prodTitle]) {
      itemTotals[prodTitle] = { qty: 0, amount: 0, unit: s.unit || "" };
    }
    itemTotals[prodTitle].qty = Math.round((itemTotals[prodTitle].qty + (s.qty || 1)) * 100) / 100;
    itemTotals[prodTitle].amount = itemTotals[prodTitle].amount + s.amount;
  }

  let catLines = [];
  for (let cKey in groupTotals) {
    catLines.push("• <strong>" + cKey + ":</strong> " + groupTotals[cKey].toLocaleString() + " UGX");
  }
  document.getElementById("repCategoryBreakdown").innerHTML = catLines.length > 0 ? catLines.join("<br>") : "No records yet.";

  let sortedItems = [];
  for (let iKey in itemTotals) {
    sortedItems.push({ name: iKey, qty: itemTotals[iKey].qty, amount: itemTotals[iKey].amount, unit: itemTotals[iKey].unit });
  }
  for (let x = 0; x < sortedItems.length; x++) {
    for (let y = x + 1; y < sortedItems.length; y++) {
      if (sortedItems[y].amount > sortedItems[x].amount) {
        let temp = sortedItems[x];
        sortedItems[x] = sortedItems[y];
        sortedItems[y] = temp;
      }
    }
  }

  let bestLines = [];
  let maxShow = sortedItems.length < 5 ? sortedItems.length : 5;
  for (let b = 0; b < maxShow; b++) {
    let it = sortedItems[b];
    bestLines.push((b + 1) + ". " + it.name + " (" + it.qty + " " + it.unit + " — " + it.amount.toLocaleString() + " UGX)");
  }
  document.getElementById("repBestSellers").innerHTML = bestLines.length > 0 ? bestLines.join("<br>") : "No records yet.";
}

function printClosingReport() {
  window.print();
}

function openMonthlyReport() {
  calculateTotals();
  let now = new Date();
  let currentMonthLabel = now.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  let todayRev = businessType === "MOMO_AGENT" ? agentGrossCommission : allSalesTotal;
  let monthRevenue = todayRev;
  let monthExpenses = expensesGrandTotal;
  let daysCounted = (sales.length > 0 || expenses.length > 0) ? 1 : 0;
  let historyHtml = "";

  for (let i = 0; i < monthlyArchive.length; i++) {
    let entry = monthlyArchive[i];
    monthRevenue = monthRevenue + (entry.totalSales || 0);
    monthExpenses = monthExpenses + (entry.totalExpenses || 0);
    daysCounted = daysCounted + 1;
    historyHtml += "<p style='margin:4px 0; font-size:12px;'>• " + entry.dateLabel + ": <strong>" + (entry.totalSales || 0).toLocaleString() + " UGX</strong></p>";
  }

  let monthNet = monthRevenue - monthExpenses;
  let revLabel = businessType === "MOMO_AGENT" ? "Monthly Gross Commission:" : "Monthly Total Revenue:";
  document.getElementById("monthlyReportTitle").innerText = "Full Month Report — " + currentMonthLabel;
  let summaryHtml = "<p><strong>Days Recorded:</strong> " + daysCounted + " days</p>";
  summaryHtml += "<p><strong>Monthly Net Income:</strong> " + monthNet.toLocaleString() + " UGX</p>";
  summaryHtml += "<p><strong>" + revLabel + "</strong> " + monthRevenue.toLocaleString() + " UGX</p>";
  summaryHtml += "<p><strong>Monthly Total Expenses:</strong> - " + monthExpenses.toLocaleString() + " UGX</p>";
  summaryHtml += "<hr style='border:0; border-top:1px solid #000000; margin:8px 0;'>";
  summaryHtml += "<strong>Daily Breakdown:</strong>" + (historyHtml !== "" ? historyHtml : "<p>Today is the first active day this month.</p>");

  document.getElementById("monthlyReportBody").innerHTML = summaryHtml;
  document.getElementById("monthlyReportCard").classList.remove("hidden");
}

function closeMonthlyReport() {
  document.getElementById("monthlyReportCard").classList.add("hidden");
}

function printMonthlyReport() {
  window.print();
}

function closeDay() {
  let enteredPin = prompt("Enter Owner PIN to archive today's report and start a new day:");
  if (enteredPin === ownerPin) {
    calculateTotals();
    let dayRev = businessType === "MOMO_AGENT" ? agentGrossCommission : allSalesTotal;
    monthlyArchive.unshift({
      dateLabel: dayOpeningStamp + " to " + getCurrentDateTime(),
      totalSales: dayRev,
      totalExpenses: expensesGrandTotal,
      netSales: dayRev - expensesGrandTotal,
      salesList: sales
    });
    localStorage.setItem("shopMonthlyArchive", JSON.stringify(monthlyArchive));

    if (businessType === "MOMO_AGENT") {
      agentBalances.cash = drawerCashExpected;
      localStorage.setItem("shopAgentBalances", JSON.stringify(agentBalances));
    }

    sales = [];
    expenses = [];
    poultryEggsCollected = 0;
    poultryFeedBagsUsed = 0;
    dayOpeningStamp = getCurrentDateTime();
    activeDateKey = new Date().toDateString();

    localStorage.setItem("shopSales", JSON.stringify(sales));
    localStorage.setItem("shopExpenses", JSON.stringify(expenses));
    localStorage.setItem("shopPoultryEggsCollected", "0");
    localStorage.setItem("shopPoultryFeedBagsUsed", "0");
    localStorage.setItem("dukabookOpeningStamp", dayOpeningStamp);
    localStorage.setItem("dukabookActiveDateKey", activeDateKey);

    markDataChanged();
    updateSalesScreen();
    alert("Today's report has been archived into your Monthly Report, and a brand-new day has started!");
  } else {
    alert("Wrong Owner PIN.");
  }
}

function formatUgandaWhatsAppNumber(rawPhone) {
  let digits = rawPhone.replace(/[^0-9]/g, "");
  if (digits.length === 10 && digits.charAt(0) === "0") {
    digits = "256" + digits.substring(1);
  } else if (digits.length === 9) {
    digits = "256" + digits;
  }
  return digits;
}

function sendWhatsAppReport() {
  calculateTotals();
  let waPhone = formatUgandaWhatsAppNumber(ownerPhone);
  let textLines = [];

  if (businessType === "MOMO_AGENT") {
    let totalCap = drawerCashExpected + (agentBalances.mtn || 0) + (agentBalances.airtel || 0) + (agentBalances.bank || 0);
    textLines = [
      "*" + businessName + " — AGENT CLOSING STATEMENT*",
      "Opened: " + dayOpeningStamp,
      "Closed: " + getCurrentDateTime(),
      "------------------------",
      "*Net Commission: " + (agentGrossCommission - expensesGrandTotal).toLocaleString() + " UGX*",
      "Gross Commission: " + agentGrossCommission.toLocaleString() + " UGX",
      "Total Deposits (Cash In): " + agentDepositsTotal.toLocaleString() + " UGX",
      "Total Withdrawals (Cash Out): " + agentWithdrawsTotal.toLocaleString() + " UGX",
      "Closing Cash in Hand: " + drawerCashExpected.toLocaleString() + " UGX",
      "Closing MTN Float: " + (agentBalances.mtn || 0).toLocaleString() + " UGX",
      "Closing Airtel Float: " + (agentBalances.airtel || 0).toLocaleString() + " UGX",
      "Total Closing Capital: " + totalCap.toLocaleString() + " UGX",
      "_Powered by Opportunity Systems_"
    ];
  } else if (businessType === "POULTRY") {
    let pStats = getPoultrySummaryStats();
    textLines = [
      "*" + businessName + " — POULTRY FARM CLOSING REPORT*",
      "Opened: " + dayOpeningStamp,
      "Closed: " + getCurrentDateTime(),
      "------------------------",
      "Live Flock: " + pStats.totalAlive + " Birds (Mortality: " + pStats.mortRate + "%)",
      "Eggs Collected Today: " + poultryEggsCollected + " Trays",
      "Feed Used Today: " + poultryFeedBagsUsed + " Bags",
      "*Net Farm Sales: " + (allSalesTotal - expensesGrandTotal).toLocaleString() + " UGX*",
      "Expenses Deducted: -" + expensesGrandTotal.toLocaleString() + " UGX",
      "Expected Cash in Hand: " + drawerCashExpected.toLocaleString() + " UGX",
      "_Powered by Opportunity Systems_"
    ];
  } else {
    textLines = [
      "*" + businessName + " — CLOSING REPORT*",
      "Opened: " + dayOpeningStamp,
      "Closed: " + getCurrentDateTime(),
      "------------------------",
      "*Net Sales: " + (allSalesTotal - expensesGrandTotal).toLocaleString() + " UGX*",
      "Total Revenue: " + allSalesTotal.toLocaleString() + " UGX",
      "• Cash: " + cashSalesTotal.toLocaleString() + " UGX",
      "• MTN MoMo: " + mtnSalesTotal.toLocaleString() + " UGX",
      "• Airtel Money: " + airtelSalesTotal.toLocaleString() + " UGX",
      "• Card/Bank: " + cardSalesTotal.toLocaleString() + " UGX",
      "Expenses Deducted: -" + expensesGrandTotal.toLocaleString() + " UGX",
      "Expected Cash in Drawer: " + drawerCashExpected.toLocaleString() + " UGX",
      "Unpaid Credit/Mabanja: " + totalMabanjaOwed.toLocaleString() + " UGX",
      "_Powered by Opportunity Systems_"
    ];
  }

  let encodedText = encodeURIComponent(textLines.join("\n"));
  let waUrl = waPhone !== "" ? ("https://wa.me/" + waPhone + "?text=" + encodedText) : ("https://wa.me/?text=" + encodedText);
  window.open(waUrl, "_blank");
}
function downloadReportDocument() {
  calculateTotals();
  let txt = businessName + " — Daily Closing Report (Opportunity Systems)\n";
  txt += "Opened: " + dayOpeningStamp + "\n";
  txt += "Closed: " + getCurrentDateTime() + "\n";
  txt += "Net Income: " + trueNetProfit.toLocaleString() + " UGX\n";
  txt += "Cash Expenses: " + expensesGrandTotal.toLocaleString() + " UGX\n";
  txt += "Expected Cash in Drawer: " + drawerCashExpected.toLocaleString() + " UGX\n";
  let blob = new Blob([txt], { type: "text/plain" });
  let link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "DukaBook_Closing_Report.txt";
  link.click();
}

function saveOwnerSettings() {
  let nType = document.getElementById("settingsBusinessType").value;
  let nName = document.getElementById("ownerNameInput").value.trim();
  let nShop = document.getElementById("shopNameInput").value.trim();
  let nPhone = document.getElementById("ownerPhoneInput").value.trim();
  let nPin = document.getElementById("newPinInput").value.trim();

  businessType = nType;
  if (nName !== "") ownerName = nName;
  if (nShop !== "") businessName = nShop;
  if (nPhone !== "") ownerPhone = nPhone;
  if (nPin.length === 4) ownerPin = nPin;

  localStorage.setItem("shopBusinessType", businessType);
  localStorage.setItem("shopOwnerName", ownerName);
  localStorage.setItem("shopBusinessName", businessName);
  localStorage.setItem("shopOwnerPhone", ownerPhone);
  localStorage.setItem("shopOwnerPin", ownerPin);
  applyBusinessBranding();
  applyBusinessTypeUI();
  updateSalesScreen();
  markDataChanged();
  alert("Owner settings and business type saved!");
}

function logoutShopAccount() {
  let enteredPin = prompt("Enter 4-Digit Owner PIN to Log Out / Switch Business (Make sure Cloud Synced is green first!):");
  if (enteredPin === ownerPin) {
    localStorage.removeItem("shopOwnerName");
    localStorage.removeItem("shopOwnerPhone");
    localStorage.removeItem("shopBusinessName");
    localStorage.removeItem("shopSales");
    localStorage.removeItem("shopDebts");
    localStorage.removeItem("shopStocks");
    localStorage.removeItem("shopExpenses");
    localStorage.removeItem("shopBatches");
    localStorage.removeItem("shopAgentBalances");
    localStorage.removeItem("shopPoultryFlocks");
    localStorage.removeItem("shopPoultryEggsCollected");
    localStorage.removeItem("shopPoultryFeedBagsUsed");
    localStorage.removeItem("shopMonthlyArchive");
    location.reload();
  } else {
    alert("Wrong Owner PIN.");
  }
}

function contactSupportWhatsApp() {
  let msg = encodeURIComponent("Hello Opportunity Systems Support! I need help with my DukaBook business: " + (businessName || "New Business") + " (" + (ownerPhone || "") + ")");
  window.open("https://wa.me/256702671719/?text=" + msg, "_blank");
}

function toggleSupportFaq() {
  let faq = document.getElementById("supportFaqBox");
  if (faq.classList.contains("hidden")) {
    faq.classList.remove("hidden");
  } else {
    faq.classList.add("hidden");
  }
}
function downloadBackup() {
  let dataStr = JSON.stringify({
    ownerName: ownerName,
    businessName: businessName,
    businessType: businessType,
    ownerPhone: ownerPhone,
    sales: sales,
    debts: debts,
    stocks: stocks,
    expenses: expenses,
    batches: batches,
    agentBalances: agentBalances,
    poultryFlocks: poultryFlocks,
    monthlyArchive: monthlyArchive
  });
  let blob = new Blob([dataStr], { type: "application/json" });
  let link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "DukaBook_Backup.json";
  link.click();
}

function restoreBackup(event) {
  let file = event.target.files[0];
  if (file) {
    let reader = new FileReader();
    reader.onload = function(e) {
      let data = JSON.parse(e.target.result);
      sales = data.sales || [];
      debts = data.debts || [];
      stocks = data.stocks || [];
      expenses = data.expenses || [];
      batches = data.batches || [];
      agentBalances = data.agentBalances || { cash: 0, mtn: 0, airtel: 0, bank: 0 };
      poultryFlocks = data.poultryFlocks || [];
      monthlyArchive = data.monthlyArchive || [];
      localStorage.setItem("shopSales", JSON.stringify(sales));
      localStorage.setItem("shopDebts", JSON.stringify(debts));
      localStorage.setItem("shopStocks", JSON.stringify(stocks));
      localStorage.setItem("shopExpenses", JSON.stringify(expenses));
      localStorage.setItem("shopBatches", JSON.stringify(batches));
      localStorage.setItem("shopAgentBalances", JSON.stringify(agentBalances));
      localStorage.setItem("shopPoultryFlocks", JSON.stringify(poultryFlocks));
      localStorage.setItem("shopMonthlyArchive", JSON.stringify(monthlyArchive));
      location.reload();
    };
    reader.readAsText(file);
  }
}
let foundCloudShopsCache = [];

function applyRestoredShopObject(shopData) {
  if (shopData && shopData.fullBackupJson) {
    let parsed = JSON.parse(shopData.fullBackupJson);
    ownerName = parsed.ownerName || shopData.ownerName || "";
    businessName = parsed.businessName || shopData.businessName || "";
    businessType = parsed.businessType || "RETAIL";
    ownerPhone = parsed.ownerPhone || shopData.ownerPhone || "";
    sales = parsed.sales || [];
    debts = parsed.debts || [];
    stocks = parsed.stocks || [];
    expenses = parsed.expenses || [];
    batches = parsed.batches || [];
    agentBalances = parsed.agentBalances || { cash: 0, mtn: 0, airtel: 0, bank: 0 };
    poultryFlocks = parsed.poultryFlocks || [];
    poultryEggsCollected = parsed.poultryEggsCollected || 0;
    poultryFeedBagsUsed = parsed.poultryFeedBagsUsed || 0;
    monthlyArchive = parsed.monthlyArchive || [];
    templates = parsed.templates || templates;

    localStorage.setItem("shopOwnerName", ownerName);
    localStorage.setItem("shopBusinessName", businessName);
    localStorage.setItem("shopBusinessType", businessType);
    localStorage.setItem("shopOwnerPhone", ownerPhone);
    localStorage.setItem("shopSales", JSON.stringify(sales));
    localStorage.setItem("shopDebts", JSON.stringify(debts));
    localStorage.setItem("shopStocks", JSON.stringify(stocks));
    localStorage.setItem("shopExpenses", JSON.stringify(expenses));
    localStorage.setItem("shopBatches", JSON.stringify(batches));
    localStorage.setItem("shopAgentBalances", JSON.stringify(agentBalances));
    localStorage.setItem("shopPoultryFlocks", JSON.stringify(poultryFlocks));
    localStorage.setItem("shopPoultryEggsCollected", String(poultryEggsCollected));
    localStorage.setItem("shopPoultryFeedBagsUsed", String(poultryFeedBagsUsed));
    localStorage.setItem("shopMonthlyArchive", JSON.stringify(monthlyArchive));
    localStorage.setItem("shopBatchTemplates", JSON.stringify(templates));

    alert("Welcome back, " + businessName + "! Your records have been restored.");
    location.reload();
  } else {
    alert("No cloud backup data found for that business.");
  }
}

function restoreFromCloud() {
  document.getElementById("restorePhoneInput").value = ownerPhone || "";
  document.getElementById("restoreStepPhone").classList.remove("hidden");
  document.getElementById("restoreStepPick").classList.add("hidden");
  document.getElementById("restoreModalMsg").innerText = "";
  document.getElementById("dukabookRestoreModal").classList.remove("hidden");
}

function closeRestoreModal() {
  document.getElementById("dukabookRestoreModal").classList.add("hidden");
}

function selectCloudShopByIndex(idx) {
  if (foundCloudShopsCache[idx]) {
    applyRestoredShopObject(foundCloudShopsCache[idx]);
  }
}

function searchCloudBusinesses() {
  let phoneToFind = document.getElementById("restorePhoneInput").value.trim();
  let msgBox = document.getElementById("restoreModalMsg");
  if (phoneToFind !== "") {
    msgBox.style.color = "#1e3a8a";
    msgBox.innerText = "Searching DukaBook Cloud...";
    fetch(API_BASE + "/shop/" + encodeURIComponent(phoneToFind))
      .then(function(res) {
        if (res.ok) {
          res.json().then(function(shopList) {
            if (Array.isArray(shopList) && shopList.length === 1) {
              msgBox.innerText = "";
              applyRestoredShopObject(shopList[0]);
            } else if (Array.isArray(shopList) && shopList.length > 1) {
              foundCloudShopsCache = shopList;
              msgBox.innerText = "";
              let btnsHtml = "";
              for (let i = 0; i < shopList.length; i++) {
                let bName = shopList[i].businessName || "Unnamed Business";
                btnsHtml += "<button class='btn' style='margin-bottom:6px; text-align:left;' onclick='selectCloudShopByIndex(" + i + ")'>" + (i + 1) + ". " + bName + "</button>";
              }
              document.getElementById("restoreBusinessButtons").innerHTML = btnsHtml;
              document.getElementById("restoreStepPhone").classList.add("hidden");
              document.getElementById("restoreStepPick").classList.remove("hidden");
            } else {
              msgBox.style.color = "#dc2626";
              msgBox.innerText = "No cloud backup found for that phone number.";
            }
          });
        } else {
          msgBox.style.color = "#dc2626";
          msgBox.innerText = "Could not reach DukaBook Cloud. Try again in a moment.";
        }
      })
      .catch(function() {
        msgBox.style.color = "#dc2626";
        msgBox.innerText = "No internet connection. Check your data and try again.";
      });
  } else {
    msgBox.style.color = "#dc2626";
    msgBox.innerText = "Please enter your phone number first.";
  }
}
function openAdminView() {
  let cleanMyPhone = ownerPhone.replace(/[^0-9]/g, "");
  let isOwnerDevice = cleanMyPhone.slice(-9) === "702671719";
  let isAdminUrl = window.location.search.indexOf("admin=true") !== -1;

  if (isOwnerDevice || isAdminUrl) {
    let secretPass = prompt("Enter DukaBook Admin Secret Password:");
    if (secretPass && secretPass.trim() !== "") {
      fetch(API_BASE + "/admin/shops/" + encodeURIComponent(secretPass.trim()))
        .then(function(res) {
          if (res.ok) {
            res.json().then(function(shopsList) {
              document.getElementById("adminTotalShops").innerText = shopsList.length;
              let rowsHtml = "";
              for (let i = 0; i < shopsList.length; i++) {
                let item = shopsList[i];
                let sName = item.businessName || "Unnamed Shop";
                let oName = item.ownerName || "Unknown Owner";
                let oPhone = item.ownerPhone || "No Phone";
                let activeTime = item.lastActive || "N/A";
                let stockCount = 0;
                let salesSum = 0;

                if (item.fullBackupJson) {
                  try {
                    let backupData = JSON.parse(item.fullBackupJson);
                    let shopStocks = backupData.stocks || [];
                    let shopSales = backupData.sales || [];
                    stockCount = shopStocks.length;
                    for (let j = 0; j < shopSales.length; j++) {
                      salesSum = salesSum + (shopSales[j].amount || 0);
                    }
                  } catch (err) {
                    stockCount = 0;
                    salesSum = 0;
                  }
                }

                rowsHtml += "<tr>";
                rowsHtml += "<td><strong>" + sName + "</strong><br><small>" + oName + "</small></td>";
                rowsHtml += "<td>" + oPhone + "</td>";
                rowsHtml += "<td>" + stockCount + " items</td>";
                rowsHtml += "<td>" + salesSum.toLocaleString() + "</td>";
                rowsHtml += "<td>" + activeTime + "</td>";
                rowsHtml += "</tr>";
              }
              document.getElementById("adminShopsTable").innerHTML = rowsHtml;
              document.getElementById("adminModalBox").classList.remove("hidden");
            });
          } else {
            alert("Access Denied: Wrong Admin Password.");
          }
        })
        .catch(function() {
          alert("Could not connect to server. Try again in a moment.");
        });
    }
  }
}

function closeAdminView() {
  document.getElementById("adminModalBox").classList.add("hidden");
}

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js");
}

window.addEventListener("online", function() {
  triggerCloudBackup(false);
});

window.addEventListener("offline", function() {
  updateSyncBadge(false);
});

setInterval(function() {
  if (navigator.onLine && hasPendingSync) {
    triggerCloudBackup(false);
  }
}, 15000);

checkAutomaticNewDay();
applyLanguage();
applyBusinessBranding();
checkOnboardingStatus();
updateClock();
setInterval(updateClock, 1000);
updateSalesScreen();
updateStockScreen();
updateBatchScreen();
updateDebtScreen();
updateSyncBadge(!hasPendingSync);

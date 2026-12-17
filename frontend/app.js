const API_BASE = "https://dukabook.onrender.com/api";
const APP_VERSION = "2.7";

let sales = JSON.parse(localStorage.getItem("shopSales")) || new Array();
let debts = JSON.parse(localStorage.getItem("shopDebts")) || new Array();
let stocks = JSON.parse(localStorage.getItem("shopStocks")) || new Array();
let expenses = JSON.parse(localStorage.getItem("shopExpenses")) || new Array();
let batches = JSON.parse(localStorage.getItem("shopBatches")) || new Array();
let monthlyArchive = JSON.parse(localStorage.getItem("shopMonthlyArchive")) || new Array();
let agentBalances = JSON.parse(localStorage.getItem("shopAgentBalances")) || { cash: 0, mtn: 0, airtel: 0, bank: 0 };
let poultryFlocks = JSON.parse(localStorage.getItem("shopPoultryFlocks")) || new Array();
let poultryEggsCollected = parseInt(localStorage.getItem("shopPoultryEggsCollected")) || 0;
let poultryFeedBagsUsed = parseFloat(localStorage.getItem("shopPoultryFeedBagsUsed")) || 0;
let cattleList = JSON.parse(localStorage.getItem("shopCattleList")) || new Array();
let workersList = JSON.parse(localStorage.getItem("shopWorkersList")) || new Array();
let cachedUserBusinesses = JSON.parse(localStorage.getItem("dukabookUserBusinesses")) || new Array();

let ownerName = localStorage.getItem("shopOwnerName") || "";
let ownerPhone = localStorage.getItem("shopOwnerPhone") || "";
let businessName = localStorage.getItem("shopBusinessName") || "";
let businessType = localStorage.getItem("shopBusinessType") || "RETAIL";
let ownerAvatarPhoto = localStorage.getItem("shopOwnerAvatar") || "";
let ownerPin = localStorage.getItem("shopOwnerPin") || "1234";
let currentLang = localStorage.getItem("dukabookLang") || "EN";
let hasPendingSync = localStorage.getItem("dukabookPendingSync") === "true";
let tourStep = parseInt(localStorage.getItem("dukabookTourStep") || "1");
let tourDismissed = localStorage.getItem("dukabookTourDismissed") === "true";
let showProfit = false;

let activeSalesFilter = "ALL";
let activeStockFilter = "ALL";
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
function normalizeItemKey(rawText) {
  return (rawText || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

let activeBusinessId = localStorage.getItem("shopBusinessId") || "";
if (activeBusinessId === "" && businessName !== "") {
  activeBusinessId = "BIZ-" + normalizeItemKey(businessName) + "-" + businessType;
  localStorage.setItem("shopBusinessId", activeBusinessId);
}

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
    sales = new Array();
    expenses = new Array();
    poultryEggsCollected = 0;
    poultryFeedBagsUsed = 0;
    localStorage.setItem("shopSales", "[]");
    localStorage.setItem("shopExpenses", "[]");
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
        if (w > maxSide) { h = Math.round(h * (maxSide / w)); w = maxSide; }
      } else {
        if (h > maxSide) { w = Math.round(w * (maxSide / h)); h = maxSide; }
      }
      canvas.width = w;
      canvas.height = h;
      let ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, w, h);
      callbackFn(canvas.toDataURL("image/jpeg", 0.65));
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(fileObj);
}
const LANG_DICT = {
  EN: { langBtn: "Luganda", navHome: "Home", navSales: "Sales", navStock: "Stock", navDebts: "Mabanja", navMore: "More" },
  LUG: { langBtn: "English", navHome: "Awaka", navSales: "Okutunda", navStock: "Ebintu", navDebts: "Amabanja", navMore: "Ebirala" }
};

const HELP_GUIDES = {
  SALES: {
    EN: [
      "Sales Screen Guide:",
      "1. Filter recent entries using All Sales, Mobile Money, or Cash.",
      "2. Tap + New Sale at the bottom to record a sale linked to your stock, chicken batch, or cow ear tag."
    ],
    LUG: [
      "Okutunda:",
      "1. Londa All Sales, Mobile Money, oba Cash okulaba ebitundiddwa.",
      "2. Nyiga + New Sale wansi owandiike ky'otunze."
    ]
  },
  STOCK: {
    EN: [
      "Inventory, Flock & Herd Guide:",
      "1. Use the search bar or filter pills to check quantities, active flocks, or healthy/sick cattle.",
      "2. Tap + Add at the bottom to add products, flocks, or ear-tagged cows."
    ],
    LUG: [
      "Ebintu mu Stock / Ffaamu:",
      "1. Noonya ekintu oba nyiga ku bupande waggulu okulaba ebikendedde.",
      "2. Nyiga + Add wansi okwongeramu ebintu, enkoko, oba ente."
    ]
  },
  DEBTS: {
    EN: [
      "Mabanja (Credit) Guide:",
      "1. Tap Remind to send an automatic WhatsApp balance reminder.",
      "2. Tap Pay when a customer pays—cash is added straight into today's sales!"
    ],
    LUG: [
      "Ekitabo ky'Amabanja:",
      "1. Nyiga Remind oweereze kasitoma obubaka ku WhatsApp.",
      "2. Nyiga Pay bw'asasula—ssente zigenda butereevu mu ddrowa ya leero!"
    ]
  },
  EXPENSES: {
    EN: [
      "Workers, Cash Count & Reports:",
      "1. Manage Workers & Salaries, log expenses, and verify your Cash Drawer Count.",
      "2. Print your Closing or Livestock P&L Report or send it to Owner WhatsApp."
    ],
    LUG: [
      "Abakozi, Ebirala & Alipoota:",
      "1. Wandiika abakozi n'emisaala gyabwe, ssente ezisaasaanyiziddwa, era obale ddrowa.",
      "2. Kuba alipoota ku kyapa oba giweereze ku WhatsApp!"
    ]
  }
};

function toggleSectionHelp(sectionKey) {
  let guideObj = HELP_GUIDES[sectionKey] || HELP_GUIDES.SALES;
  let lines = currentLang === "LUG" ? guideObj.LUG : guideObj.EN;
  let box = document.getElementById("helpBox_" + sectionKey);
  if (box) {
    if (box.classList.contains("hidden")) {
      box.style.cssText = "background:#eff6ff; border:1px solid #93c5fd; border-radius:12px; padding:10px 12px; font-size:12px; margin-bottom:12px; color:#1e293b; line-height:1.5;";
      box.textContent = "";
      for (let i = 0; i < lines.length; i++) {
        let p = document.createElement("div");
        if (i === 0) p.style.fontWeight = "bold";
        p.textContent = lines[i];
        box.appendChild(p);
      }
      box.classList.remove("hidden");
    } else {
      box.classList.add("hidden");
    }
  }
}

function togglePageHelp(sectionKey) {
  toggleSectionHelp(sectionKey);
}
function ensureSpotlightBannerExists() {
  let banner = document.getElementById("spotlightCoachBanner");
  let container = document.getElementById("mainAppContainer");
  if (!banner && container) {
    banner = document.createElement("div");
    banner.id = "spotlightCoachBanner";
    banner.className = "no-print";
    banner.style.cssText = "background:#fef9c3; border:2px solid #eab308; border-radius:12px; padding:10px 12px; margin-bottom:12px;";

    let topRow = document.createElement("div");
    topRow.style.display = "flex";
    topRow.style.justifyContent = "space-between";
    topRow.style.alignItems = "center";

    let titleStrong = document.createElement("strong");
    titleStrong.id = "coachStepTitle";
    titleStrong.style.color = "#854d0e";
    titleStrong.style.fontSize = "13px";
    titleStrong.textContent = "Step 1 of 3";

    let skipBtn = document.createElement("button");
    skipBtn.type = "button";
    skipBtn.style.cssText = "background:none; border:none; color:#854d0e; font-weight:bold; cursor:pointer; font-size:12px;";
    skipBtn.textContent = "Skip ✕";
    skipBtn.onclick = dismissSpotlightTour;

    topRow.appendChild(titleStrong);
    topRow.appendChild(skipBtn);

    let descP = document.createElement("p");
    descP.id = "coachStepDesc";
    descP.style.cssText = "margin:4px 0 0 0; font-size:12px; color:#713f12;";

    banner.appendChild(topRow);
    banner.appendChild(descP);
    container.insertBefore(banner, container.firstChild);
  }
  return banner;
}

function updateSpotlightCoach() {
  let banner = ensureSpotlightBannerExists();
  let bSales = document.getElementById("bnavSALES");
  let bStock = document.getElementById("bnavSTOCK");
  let bMore = document.getElementById("bnavMORE");
  if (bSales) bSales.classList.remove("tour-glow");
  if (bStock) bStock.classList.remove("tour-glow");
  if (bMore) bMore.classList.remove("tour-glow");

  if (!banner || tourDismissed || ownerName === "") {
    if (banner) banner.classList.add("hidden");
  } else {
    banner.classList.remove("hidden");
    let titleEl = document.getElementById("coachStepTitle");
    let descEl = document.getElementById("coachStepDesc");
    if (tourStep === 1) {
      if (businessType === "SERVICE") {
        tourStep = 2;
        localStorage.setItem("dukabookTourStep", "2");
      } else {
        titleEl.textContent = "Step 1 of 3: Add Stock, Flock or Cattle";
        descEl.textContent = "Tap the glowing Stock/Herd tab at the bottom to add your items or load sample data.";
        if (bStock) bStock.classList.add("tour-glow");
      }
    }
    if (tourStep === 2) {
      titleEl.textContent = "Step 2 of 3: Record Your First Sale";
      descEl.textContent = "Tap the glowing Sales tab below and tap '+ New Sale' to record a transaction.";
      if (bSales) bSales.classList.add("tour-glow");
    }
    if (tourStep === 3) {
      titleEl.textContent = "Step 3 of 3: Check Reports, Workers & Cash Count";
      descEl.textContent = "Tap the glowing More tab to manage workers, count cash, and view P&L reports!";
      if (bMore) bMore.classList.add("tour-glow");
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

function restartGuidedTour() {
  restartSpotlightTour();
}

function closeAllSheets() {
  document.getElementById("newEntrySheet").classList.add("hidden");
  document.getElementById("addItemSheet").classList.add("hidden");
  document.getElementById("addDebtSheet").classList.add("hidden");
  document.getElementById("addBusinessSheet").classList.add("hidden");
  document.getElementById("newBatchSheet").classList.add("hidden");
}

function openNewEntrySheet() {
  populateSaleStockDropdown();
  if (businessType === "POULTRY") populatePoultryBatchDropdown();
  if (businessType === "CATTLE") populateCattleTagDropdown();
  document.getElementById("newEntrySheet").classList.remove("hidden");
}

function openAddItemSheet() {
  document.getElementById("addItemSheet").classList.remove("hidden");
}

function openAddDebtSheet() {
  document.getElementById("addDebtSheet").classList.remove("hidden");
}

function openAddBusinessSheet() {
  document.getElementById("currentPhonePreview").textContent = ownerPhone;
  document.getElementById("addBusinessSheet").classList.remove("hidden");
}

function openNewBatchSheet() {
  document.getElementById("newBatchSheet").classList.remove("hidden");
}
function setPillButtons(containerId, itemsList, isFilterPill) {
  let box = document.getElementById(containerId);
  if (!box) return;
  box.textContent = "";
  for (let i = 0; i < itemsList.length; i++) {
    let item = itemsList[i];
    let btn = document.createElement("button");
    btn.type = "button";
    btn.className = isFilterPill ? ("filter-pill" + (item.active ? " active" : "")) : "portion-btn";
    btn.textContent = item.label;
    if (isFilterPill) {
      btn.onclick = (function(code, bEl) {
        return function() { setStockFilter(code, bEl); };
      })(item.code, btn);
    } else {
      btn.onclick = (function(title, price) {
        return function() { fillServicePreset(title, price); };
      })(item.title, item.price);
    }
    box.appendChild(btn);
  }
}

function applyBusinessTypeUI() {
  let d = LANG_DICT[currentLang] || LANG_DICT.EN;
  document.getElementById("lblNavHome").textContent = d.navHome;
  document.getElementById("lblNavSales").textContent = d.navSales;
  document.getElementById("lblNavStock").textContent = d.navStock;
  document.getElementById("lblNavDebts").textContent = d.navDebts;
  document.getElementById("lblNavMore").textContent = d.navMore;

  let stdForm = document.getElementById("standardSalesForm");
  let agentForm = document.getElementById("momoAgentForm");
  let poultryEggBar = document.getElementById("poultryEggBar");
  let stdStockMgr = document.getElementById("standardStockManager");
  let agentFloatMgr = document.getElementById("agentFloatManager");
  let staffBoard = document.getElementById("serviceStaffBoard");
  let poultryFlockList = document.getElementById("poultryFlockList");
  let poultryFlockForm = document.getElementById("poultryFlockFormWrap");
  let poultryVacMgr = document.getElementById("poultryVaccineManager");
  let cattleListEl = document.getElementById("cattleAnimalsList");
  let cattleFormEl = document.getElementById("cattleAddFormWrap");
  let stdBatchMgr = document.getElementById("standardBatchManager");
  let pBatchWrap = document.getElementById("poultryBatchSaleWrap");
  let cTagWrap = document.getElementById("cattleTagSaleWrap");

  let stockPicker = document.getElementById("stockPickerWrapper");
  let servicePresets = document.getElementById("serviceQuickPresets");
  let serviceStaff = document.getElementById("serviceStaffWrapper");
  let qtyPortionWrap = document.getElementById("qtyAndPortionWrapper");
  let costWrap = document.getElementById("costPriceWrapper");

  stdForm.classList.remove("hidden");
  agentForm.classList.add("hidden");
  poultryEggBar.classList.add("hidden");
  stdStockMgr.classList.remove("hidden");
  agentFloatMgr.classList.add("hidden");
  staffBoard.classList.add("hidden");
  poultryFlockList.classList.add("hidden");
  poultryFlockForm.classList.add("hidden");
  poultryVacMgr.classList.add("hidden");
  if (cattleListEl) cattleListEl.classList.add("hidden");
  if (cattleFormEl) cattleFormEl.classList.add("hidden");
  stdBatchMgr.classList.remove("hidden");
  if (pBatchWrap) pBatchWrap.classList.add("hidden");
  if (cTagWrap) cTagWrap.classList.add("hidden");

  stockPicker.classList.remove("hidden");
  servicePresets.classList.add("hidden");
  serviceStaff.classList.add("hidden");
  qtyPortionWrap.classList.remove("hidden");
  costWrap.classList.remove("hidden");

  setPillButtons("stockFilterPills", [
    { label: "All Items", code: "ALL", active: true },
    { label: "In Stock", code: "IN_STOCK", active: false },
    { label: "Low Stock", code: "LOW", active: false }
  ], true);
  if (businessType === "POULTRY") {
    document.getElementById("lblNavSales").textContent = "Farm Sales";
    document.getElementById("lblNavStock").textContent = "Flock";
    document.getElementById("titlePageSales").textContent = "Farm Sales";
    document.getElementById("subPageSales").textContent = "Track eggs, broilers & batch revenue";
    document.getElementById("titlePageStock").textContent = "Flock & Stock";
    document.getElementById("subPageStock").textContent = "Track chicken batches, mortality & egg trays";
    document.getElementById("sheetEntryTitle").textContent = "Record Farm Sale";
    document.getElementById("sheetItemTitle").textContent = "Add Chicken Batch or Product";
    document.getElementById("btnOpenNewSale").textContent = "+ Record Farm Sale";
    document.getElementById("btnOpenAddItem").textContent = "+ Add Chicken Batch / Product";
    poultryEggBar.classList.remove("hidden");
    poultryFlockList.classList.remove("hidden");
    poultryFlockForm.classList.remove("hidden");
    poultryVacMgr.classList.remove("hidden");
    stdBatchMgr.classList.add("hidden");
    if (pBatchWrap) pBatchWrap.classList.remove("hidden");
    populatePoultryBatchDropdown();
    servicePresets.classList.remove("hidden");
    setPillButtons("servicePresetButtons", [
      { label: "1 Tray Eggs (12k)", title: "Tray of Eggs (30)", price: 12000 },
      { label: "1 Broiler (15k)", title: "Broiler Chicken", price: 15000 },
      { label: "Off-Layer (13k)", title: "Off-Layer Chicken", price: 13000 },
      { label: "Manure Sack (8k)", title: "Chicken Manure Sack", price: 8000 }
    ], false);
  } else if (businessType === "CATTLE") {
    document.getElementById("lblNavSales").textContent = "Cattle Sales";
    document.getElementById("lblNavStock").textContent = "Herd";
    document.getElementById("titlePageSales").textContent = "Milk & Cattle Sales";
    document.getElementById("subPageSales").textContent = "Track milk liters, calves & live cattle sales";
    document.getElementById("titlePageStock").textContent = "Cattle Herd (Ear Tags)";
    document.getElementById("subPageStock").textContent = "Individual ear-tag tracking, health & weight";
    document.getElementById("sheetEntryTitle").textContent = "Record Milk or Cattle Sale";
    document.getElementById("sheetItemTitle").textContent = "Add New Cow / Ear Tag";
    document.getElementById("btnOpenNewSale").textContent = "+ Record Milk / Cattle Sale";
    document.getElementById("btnOpenAddItem").textContent = "+ Add Cattle Ear Tag";
    if (cTagWrap) cTagWrap.classList.remove("hidden");
    if (cattleListEl) cattleListEl.classList.remove("hidden");
    if (cattleFormEl) cattleFormEl.classList.remove("hidden");
    stdBatchMgr.classList.add("hidden");
    populateCattleTagDropdown();
    setPillButtons("stockFilterPills", [
      { label: "All Cattle", code: "ALL", active: true },
      { label: "Healthy / Active", code: "IN_STOCK", active: false },
      { label: "Sick / Alert", code: "LOW", active: false }
    ], true);
    servicePresets.classList.remove("hidden");
    setPillButtons("servicePresetButtons", [
      { label: "Fresh Milk (1,200/L)", title: "Fresh Milk (Litre)", price: 1200 },
      { label: "Bull Calf (450k)", title: "Bull Calf Sale", price: 450000 },
      { label: "Live Animal Sale", title: "Live Cow / Bull Sale", price: 1800000 }
    ], false);
  } else if (businessType === "MOMO_AGENT") {
    document.getElementById("lblNavSales").textContent = "Ledger";
    document.getElementById("lblNavStock").textContent = "Floats";
    document.getElementById("titlePageSales").textContent = "Agent Ledger";
    document.getElementById("subPageSales").textContent = "Deposits, withdrawals & commission";
    document.getElementById("titlePageStock").textContent = "E-Floats & Cash";
    document.getElementById("subPageStock").textContent = "Manage MTN, Airtel & Bank float";
    document.getElementById("sheetEntryTitle").textContent = "New Agent Transaction";
    document.getElementById("btnOpenNewSale").textContent = "+ New Transaction";
    stdForm.classList.add("hidden");
    agentForm.classList.remove("hidden");
    stdStockMgr.classList.add("hidden");
    agentFloatMgr.classList.remove("hidden");
    stdBatchMgr.classList.add("hidden");
    document.getElementById("inputAgentCash").value = agentBalances.cash || 0;
    document.getElementById("inputAgentMtn").value = agentBalances.mtn || 0;
    document.getElementById("inputAgentAirtel").value = agentBalances.airtel || 0;
    document.getElementById("inputAgentBank").value = agentBalances.bank || 0;
  } else if (businessType === "SERVICE") {
    document.getElementById("lblNavSales").textContent = "Services";
    document.getElementById("lblNavStock").textContent = "Staff";
    document.getElementById("titlePageSales").textContent = "Services & Orders";
    document.getElementById("subPageSales").textContent = "Track daily services & client payments";
    document.getElementById("titlePageStock").textContent = "Staff Performance";
    document.getElementById("subPageStock").textContent = "Track earnings by stylist or attendant";
    document.getElementById("sheetEntryTitle").textContent = "Record Service / Order";
    document.getElementById("btnOpenNewSale").textContent = "+ Record Service";
    stdStockMgr.classList.add("hidden");
    staffBoard.classList.remove("hidden");
    stdBatchMgr.classList.add("hidden");
    stockPicker.classList.add("hidden");
    servicePresets.classList.remove("hidden");
    serviceStaff.classList.remove("hidden");
    qtyPortionWrap.classList.add("hidden");
    costWrap.classList.add("hidden");
    setPillButtons("servicePresetButtons", [
      { label: "Haircut (10k)", title: "Haircut / Trim", price: 10000 },
      { label: "Braiding (25k)", title: "Braiding / Styling", price: 25000 },
      { label: "Meal / Plate (8k)", title: "Meal / Plate", price: 8000 },
      { label: "Car Wash (15k)", title: "Car Wash", price: 15000 }
    ], false);
  } else {
    document.getElementById("titlePageSales").textContent = d.navSales;
    document.getElementById("subPageSales").textContent = "Track your sales performance";
    document.getElementById("titlePageStock").textContent = d.navStock;
    document.getElementById("subPageStock").textContent = "Track your stock levels";
    document.getElementById("sheetEntryTitle").textContent = "New Sale";
    document.getElementById("sheetItemTitle").textContent = "Add Item to Stock";
    document.getElementById("btnOpenNewSale").textContent = "+ New Sale";
    document.getElementById("btnOpenAddItem").textContent = "+ Add Item";
  }
}

function applyLanguage() {
  let d = LANG_DICT[currentLang] || LANG_DICT.EN;
  let btn = document.getElementById("langToggleBtn");
  if (btn) btn.textContent = d.langBtn;
  applyBusinessTypeUI();
  updateSpotlightCoach();
}

function toggleLanguage() {
  currentLang = currentLang === "EN" ? "LUG" : "EN";
  localStorage.setItem("dukabookLang", currentLang);
  applyLanguage();
  updateHomeScreen();
  updateSalesScreen();
  updateStockScreen();
  updateDebtScreen();
}
function promptOwnerAvatarOrMore() {
  let choice = confirm("Tap OK to upload/change your Owner Profile Photo, or Cancel to open More & Settings.");
  if (choice) {
    document.getElementById("ownerAvatarInput").click();
  } else {
    openPage("MORE");
  }
}

function handleOwnerAvatarUpload(event) {
  let file = event.target.files[0];
  if (file) {
    compressImageFile(file, function(compressedImg) {
      ownerAvatarPhoto = compressedImg;
      localStorage.setItem("shopOwnerAvatar", ownerAvatarPhoto);
      markDataChanged();
      updateHomeScreen();
    });
  }
}

function getUniqueUserBusinesses() {
  let seenKeys = {};
  let uniqueList = new Array();
  let currentKey = normalizeItemKey(businessName) + "_" + businessType;
  seenKeys[currentKey] = true;
  uniqueList.push({
    businessId: activeBusinessId || ("BIZ-" + currentKey),
    businessName: businessName,
    businessType: businessType,
    isCurrent: true
  });

  for (let i = 0; i < cachedUserBusinesses.length; i++) {
    let item = cachedUserBusinesses[i];
    let parsedType = item.businessType || "RETAIL";
    if (item.fullBackupJson) {
      try {
        let p = JSON.parse(item.fullBackupJson);
        if (p.businessType) parsedType = p.businessType;
      } catch (e) {}
    }
    let key = normalizeItemKey(item.businessName || "") + "_" + parsedType;
    if (key !== "_" && !seenKeys[key]) {
      seenKeys[key] = true;
      uniqueList.push({
        businessId: "BIZ-" + key,
        businessName: item.businessName,
        businessType: parsedType,
        rawCloudObj: item,
        isCurrent: false
      });
    }
  }
  return uniqueList;
}

function applyBusinessBranding() {
  let displayTitle = businessName !== "" ? businessName : "DukaBook Co-Manager";
  let repHeader = document.getElementById("repShopHeader");
  if (repHeader) repHeader.textContent = displayTitle + " — CLOSING REPORT";
  document.title = displayTitle + " — DukaBook";
  let verEl = document.getElementById("footerAppVersion");
  if (verEl) verEl.textContent = APP_VERSION;
}

function checkOnboardingStatus() {
  if (ownerName === "" || ownerPhone === "" || businessName === "") {
    document.getElementById("onboardingGate").classList.remove("hidden");
    document.getElementById("mainAppContainer").classList.add("hidden");
    document.getElementById("bottomNavBar").classList.add("hidden");
  } else {
    document.getElementById("onboardingGate").classList.add("hidden");
    document.getElementById("mainAppContainer").classList.remove("hidden");
    document.getElementById("bottomNavBar").classList.remove("hidden");
    document.getElementById("ownerNameInput").value = ownerName;
    document.getElementById("shopNameInput").value = businessName;
    document.getElementById("ownerPhoneInput").value = ownerPhone;
    document.getElementById("settingsBusinessType").value = businessType;
    updateSpotlightCoach();
    fetchUserBusinessesSilently();
  }
}

function completeRegistration() {
  let rType = document.getElementById("regBusinessType").value;
  let rName = document.getElementById("regOwnerName").value.trim();
  let rPhone = document.getElementById("regOwnerPhone").value.trim();
  let rShop = document.getElementById("regShopName").value.trim();
  if (rName !== "" && rPhone !== "" && rShop !== "") {
    if (rType === "MOMO_AGENT") {
      let lineLabel = prompt("Enter Mobile Money Line / Booth Label (e.g. MTN Kira Road or Airtel Booth 1):", rShop);
      if (lineLabel && lineLabel.trim() !== "") rShop = lineLabel.trim();
    }
    businessType = rType;
    ownerName = rName;
    ownerPhone = rPhone;
    businessName = rShop;
    activeBusinessId = "BIZ-" + normalizeItemKey(businessName) + "-" + businessType;
    tourStep = 1;
    tourDismissed = false;
    localStorage.setItem("shopBusinessId", activeBusinessId);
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
    updateHomeScreen();
  } else {
    alert("Please enter your Full Name, Phone Number, and Business Name.");
  }
}
function createAdditionalBusiness() {
  let bType = document.getElementById("newBizType").value;
  let bName = document.getElementById("newBizName").value.trim();
  if (bName !== "") {
    if (bType === "MOMO_AGENT") {
      let lineLabel = prompt("Enter unique Mobile Money Line / Booth Label (e.g. Airtel Booth 2):", bName);
      if (lineLabel && lineLabel.trim() !== "") bName = lineLabel.trim();
    }
    let candidateKey = normalizeItemKey(bName) + "_" + bType;
    let existingList = getUniqueUserBusinesses();
    for (let i = 0; i < existingList.length; i++) {
      if ((normalizeItemKey(existingList[i].businessName) + "_" + existingList[i].businessType) === candidateKey) {
        alert("You already have '" + bName + "' under this category! Switching to it instead.");
        if (!existingList[i].isCurrent && existingList[i].rawCloudObj) applyRestoredShopObject(existingList[i].rawCloudObj);
        closeAllSheets();
        return;
      }
    }

    triggerCloudBackup(false);
    businessType = bType;
    businessName = bName;
    activeBusinessId = "BIZ-" + candidateKey;
    sales = new Array();
    debts = new Array();
    stocks = new Array();
    expenses = new Array();
    batches = new Array();
    poultryFlocks = new Array();
    cattleList = new Array();
    workersList = new Array();
    monthlyArchive = new Array();
    agentBalances = { cash: 0, mtn: 0, airtel: 0, bank: 0 };

    localStorage.setItem("shopBusinessId", activeBusinessId);
    localStorage.setItem("shopBusinessType", businessType);
    localStorage.setItem("shopBusinessName", businessName);
    localStorage.setItem("shopSales", "[]");
    localStorage.setItem("shopDebts", "[]");
    localStorage.setItem("shopStocks", "[]");
    localStorage.setItem("shopExpenses", "[]");
    localStorage.setItem("shopBatches", "[]");
    localStorage.setItem("shopPoultryFlocks", "[]");
    localStorage.setItem("shopCattleList", "[]");
    localStorage.setItem("shopWorkersList", "[]");
    localStorage.setItem("shopMonthlyArchive", "[]");
    localStorage.setItem("shopAgentBalances", JSON.stringify(agentBalances));

    closeAllSheets();
    document.getElementById("newBizName").value = "";
    applyBusinessBranding();
    applyBusinessTypeUI();
    markDataChanged();
    updateHomeScreen();
    updateSalesScreen();
    updateStockScreen();
    updateDebtScreen();
    alert("Created and switched to: " + businessName);
  } else {
    alert("Please enter the new business name.");
  }
}

function openPage(pageName) {
  document.getElementById("pageHome").classList.add("hidden");
  document.getElementById("pageSales").classList.add("hidden");
  document.getElementById("pageStock").classList.add("hidden");
  document.getElementById("pageDebt").classList.add("hidden");
  document.getElementById("pageMore").classList.add("hidden");

  document.getElementById("bnavHOME").classList.remove("active");
  document.getElementById("bnavSALES").classList.remove("active");
  document.getElementById("bnavSTOCK").classList.remove("active");
  document.getElementById("bnavDEBTS").classList.remove("active");
  document.getElementById("bnavMORE").classList.remove("active");

  if (pageName === "HOME") {
    document.getElementById("pageHome").classList.remove("hidden");
    document.getElementById("bnavHOME").classList.add("active");
    updateHomeScreen();
  } else if (pageName === "SALES") {
    document.getElementById("pageSales").classList.remove("hidden");
    document.getElementById("bnavSALES").classList.add("active");
    updateSalesScreen();
  } else if (pageName === "STOCK") {
    document.getElementById("pageStock").classList.remove("hidden");
    document.getElementById("bnavSTOCK").classList.add("active");
    updateStockScreen();
  } else if (pageName === "DEBTS") {
    document.getElementById("pageDebt").classList.remove("hidden");
    document.getElementById("bnavDEBTS").classList.add("active");
    updateDebtScreen();
  } else {
    document.getElementById("pageMore").classList.remove("hidden");
    document.getElementById("bnavMORE").classList.add("active");
    if (tourStep === 3) dismissSpotlightTour();
    if (businessType === "POULTRY") renderPoultryVaccines();
    updateBatchScreen();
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
    expensesGrandTotal += expenses[j].amount;
  }

  for (let i = 0; i < sales.length; i++) {
    let s = sales[i];
    if (s.isAgentTx) {
      agentGrossCommission += (s.commission || 0);
      if (s.txType === "WITHDRAW") agentWithdrawsTotal += s.amount;
      else agentDepositsTotal += s.amount;
    } else {
      if (s.method === "CASH") cashSalesTotal += s.amount;
      else if (s.method === "MTN" || s.method === "MOMO") mtnSalesTotal += s.amount;
      else if (s.method === "AIRTEL") airtelSalesTotal += s.amount;
      else if (s.method === "CARD") cardSalesTotal += s.amount;
      else mtnSalesTotal += s.amount;
      grossProfit += (s.amount - (s.cost || 0));
    }
  }

  for (let k = 0; k < stocks.length; k++) {
    totalExpectedStockSales += Math.round(stocks[k].qty * stocks[k].price);
  }

  for (let m = 0; m < debts.length; m++) {
    totalMabanjaOwed += debts[m].amount;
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
function updateHomeScreen() {
  calculateTotals();
  let greetingEl = document.getElementById("homeOwnerGreeting");
  let avatarEl = document.getElementById("ownerAvatarBadge");
  if (greetingEl) greetingEl.textContent = ownerName || "Owner";
  if (avatarEl) {
    avatarEl.textContent = "";
    if (ownerAvatarPhoto && ownerAvatarPhoto !== "") {
      let img = document.createElement("img");
      img.src = ownerAvatarPhoto;
      img.alt = "Owner";
      img.style.cssText = "width:100%; height:100%; object-fit:cover; border-radius:50%;";
      avatarEl.appendChild(img);
    } else if (ownerName) {
      let parts = ownerName.trim().split(" ");
      avatarEl.textContent = parts[0].charAt(0).toUpperCase() + (parts.length > 1 ? parts[1].charAt(0).toUpperCase() : "");
    } else {
      avatarEl.textContent = "DB";
    }
  }

  if (businessType === "MOMO_AGENT") {
    let totalFloat = (agentBalances.mtn || 0) + (agentBalances.airtel || 0) + (agentBalances.bank || 0);
    document.getElementById("homeHeroLabel").textContent = "Total E-Float Balance";
    document.getElementById("homeHeroValue").textContent = "UGX " + totalFloat.toLocaleString();
    document.getElementById("homeHeroSubLeft").textContent = "Cash: UGX " + drawerCashExpected.toLocaleString();
    document.getElementById("homeTile1Val").textContent = String(sales.length);
    document.getElementById("homeTile1Lbl").textContent = "Transactions Today";
    document.getElementById("homeTile2Val").textContent = "UGX " + agentGrossCommission.toLocaleString();
    document.getElementById("homeTile2Lbl").textContent = "Commission Earned";
  } else if (businessType === "CATTLE") {
    let activeCows = 0;
    let alertCows = 0;
    for (let c = 0; c < cattleList.length; c++) {
      if (cattleList[c].status === "ACTIVE") activeCows++;
      if (cattleList[c].status === "TREATMENT" || cattleList[c].status === "ALERT") alertCows++;
    }
    document.getElementById("homeHeroLabel").textContent = "Today's Cattle & Milk Sales";
    document.getElementById("homeHeroValue").textContent = "UGX " + allSalesTotal.toLocaleString();
    document.getElementById("homeHeroSubLeft").textContent = cattleList.length + " Ear-Tagged Animals";
    document.getElementById("homeTile1Val").textContent = String(activeCows);
    document.getElementById("homeTile1Lbl").textContent = alertCows > 0 ? (alertCows + " Sick / Alert") : "Healthy / Active";
    document.getElementById("homeTile2Val").textContent = "UGX " + totalMabanjaOwed.toLocaleString();
    document.getElementById("homeTile2Lbl").textContent = "Unpaid Milk/Cattle Credit";
  } else if (businessType === "POULTRY") {
    let pStats = getPoultrySummaryStats();
    document.getElementById("homeHeroLabel").textContent = "Today's Farm Sales";
    document.getElementById("homeHeroValue").textContent = "UGX " + allSalesTotal.toLocaleString();
    document.getElementById("homeHeroSubLeft").textContent = poultryEggsCollected + " Egg Trays Today";
    document.getElementById("homeTile1Val").textContent = String(pStats.totalAlive);
    document.getElementById("homeTile1Lbl").textContent = "Live Birds (" + pStats.mortRate + "% mort.)";
    document.getElementById("homeTile2Val").textContent = "UGX " + totalMabanjaOwed.toLocaleString();
    document.getElementById("homeTile2Lbl").textContent = "Unpaid Mabanja";
  } else if (businessType === "SERVICE") {
    document.getElementById("homeHeroLabel").textContent = "Today's Service Revenue";
    document.getElementById("homeHeroValue").textContent = "UGX " + allSalesTotal.toLocaleString();
    document.getElementById("homeHeroSubLeft").textContent = sales.length + " Clients Served";
    document.getElementById("homeTile1Val").textContent = String(sales.length);
    document.getElementById("homeTile1Lbl").textContent = "Services Today";
    document.getElementById("homeTile2Val").textContent = "UGX " + totalMabanjaOwed.toLocaleString();
    document.getElementById("homeTile2Lbl").textContent = "Unpaid Credit";
  } else {
    let lowCount = 0;
    for (let i = 0; i < stocks.length; i++) {
      if (stocks[i].qty <= 3) lowCount++;
    }
    document.getElementById("homeHeroLabel").textContent = "Today's Sales";
    document.getElementById("homeHeroValue").textContent = "UGX " + allSalesTotal.toLocaleString();
    document.getElementById("homeHeroSubLeft").textContent = sales.length + " transactions today";
    document.getElementById("homeTile1Val").textContent = String(stocks.length);
    document.getElementById("homeTile1Lbl").textContent = lowCount > 0 ? (lowCount + " Low Stock Alerts") : "Items in Stock";
    document.getElementById("homeTile2Val").textContent = "UGX " + totalMabanjaOwed.toLocaleString();
    document.getElementById("homeTile2Lbl").textContent = "Unpaid Mabanja";
  }

  document.getElementById("homeHeroSubRight").textContent = showProfit ? ("Net Profit: UGX " + trueNetProfit.toLocaleString()) : "Net Profit: *** (PIN)";

  let bizListEl = document.getElementById("homeYourBusinessesList");
  bizListEl.textContent = "";
  let uniqueBiz = getUniqueUserBusinesses();

  for (let b = 0; b < uniqueBiz.length; b++) {
    let item = uniqueBiz[b];
    let card = document.createElement("div");
    card.className = "item-card";
    card.style.cursor = "pointer";
    card.onclick = (function(idx, isCur) {
      return function() {
        if (isCur) openPage("SALES");
        else switchToUniqueBusiness(idx);
      };
    })(b, item.isCurrent);

    let left = document.createElement("div");
    left.className = "item-card-left";
    let icon = document.createElement("div");
    icon.className = "item-icon-box";
    icon.textContent = (item.businessName || "DB").charAt(0).toUpperCase();

    let info = document.createElement("div");
    let title = document.createElement("p");
    title.className = "item-card-title";
    title.textContent = (item.businessName || "My Business") + " (" + item.businessType + ")";

    let sub = document.createElement("p");
    sub.className = "item-card-sub";
    let badge = document.createElement("span");
    badge.className = item.isCurrent ? "status-badge-ok" : "mini-btn";
    badge.textContent = item.isCurrent ? "Active Now" : "Tap to Switch";
    sub.appendChild(badge);

    info.appendChild(title);
    info.appendChild(sub);
    left.appendChild(icon);
    left.appendChild(info);

    let right = document.createElement("div");
    right.className = "item-card-right";
    let arrow = document.createElement("strong");
    arrow.style.cssText = "color:#1e3a8a; font-size:16px;";
    arrow.textContent = "›";
    right.appendChild(arrow);

    card.appendChild(left);
    card.appendChild(right);
    bizListEl.appendChild(card);
  }
  updateStockAlertBanner();
}

function fetchUserBusinessesSilently() {
  if (ownerPhone !== "" && navigator.onLine) {
    fetch(API_BASE + "/shop/" + encodeURIComponent(ownerPhone))
      .then(function(res) {
        if (res.ok) {
          res.json().then(function(list) {
            if (Array.isArray(list) && list.length > 0) {
              cachedUserBusinesses = list;
              localStorage.setItem("dukabookUserBusinesses", JSON.stringify(list));
              updateHomeScreen();
            }
          });
        }
      })
      .catch(function() {});
  }
}

function switchToUniqueBusiness(idx) {
  let list = getUniqueUserBusinesses();
  if (list[idx] && !list[idx].isCurrent && list[idx].rawCloudObj) {
    triggerCloudBackup(false);
    applyRestoredShopObject(list[idx].rawCloudObj);
  }
}
function updateStockAlertBanner() {
  let alertBox = document.getElementById("stockAlertBox");
  if (!alertBox) return;
  if (businessType === "CATTLE") {
    let activeC = 0;
    let alertC = 0;
    for (let i = 0; i < cattleList.length; i++) {
      if (cattleList[i].status === "ACTIVE") activeC++;
      if (cattleList[i].status === "TREATMENT" || cattleList[i].status === "ALERT") alertC++;
    }
    if (alertC > 0) {
      alertBox.className = "alert-banner";
      alertBox.textContent = "⚠️ Cattle Alert: " + alertC + " animal(s) under treatment or due for care (" + activeC + " healthy/active)";
    } else {
      alertBox.className = "alert-ok";
      alertBox.textContent = "Cattle Herd: " + cattleList.length + " Ear-Tagged Animals (" + activeC + " Healthy / Active)";
    }
  } else if (businessType === "POULTRY") {
    let pStats = getPoultrySummaryStats();
    alertBox.className = "alert-ok";
    alertBox.textContent = "Poultry Farm: " + pStats.totalAlive + " Live Birds (" + pStats.mortRate + "% mortality) • " + poultryEggsCollected + " Egg Trays Today";
  } else if (businessType === "MOMO_AGENT") {
    let totalAllFloats = (agentBalances.mtn || 0) + (agentBalances.airtel || 0) + (agentBalances.bank || 0);
    alertBox.className = "alert-ok";
    alertBox.textContent = "Agent Status: UGX " + drawerCashExpected.toLocaleString() + " Cash • UGX " + totalAllFloats.toLocaleString() + " Total Float";
  } else if (businessType === "SERVICE") {
    alertBox.className = "alert-ok";
    alertBox.textContent = businessName + " — " + sales.length + " services completed today (UGX " + allSalesTotal.toLocaleString() + ")";
  } else {
    let lowCount = 0;
    for (let i = 0; i < stocks.length; i++) {
      if (stocks[i].qty <= 3) lowCount++;
    }
    if (lowCount > 0) {
      alertBox.className = "alert-banner";
      alertBox.textContent = "⚠️ " + lowCount + " item(s) are low in stock in " + businessName;
    } else if (stocks.length === 0) {
      alertBox.className = "alert-ok";
      alertBox.textContent = "Welcome " + ownerName + "! Tap Stock below to add items or load sample starter data.";
    } else {
      alertBox.className = "alert-ok";
      alertBox.textContent = "All " + stocks.length + " items in stock (UGX " + totalExpectedStockSales.toLocaleString() + " shelf value)";
    }
  }
}

function setSalesFilter(filterCode, btnEl) {
  activeSalesFilter = filterCode;
  let pills = document.querySelectorAll("#salesFilterPills .filter-pill");
  for (let i = 0; i < pills.length; i++) pills[i].classList.remove("active");
  if (btnEl) btnEl.classList.add("active");
  updateSalesScreen();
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
  updateHomeScreen();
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
      isAgentTx: true, txType: txType, network: netCode, name: txType + " (" + custRef + ")",
      category: netCode + " " + txType, qty: 1, amount: txAmt, commission: commAmt, method: netCode, recordedAt: getCurrentDateTime()
    });
    localStorage.setItem("shopSales", JSON.stringify(sales));
    markDataChanged();
    advanceTourTo(3);

    document.getElementById("agentCustomerRef").value = "";
    document.getElementById("agentTxAmount").value = "";
    document.getElementById("agentTxCommission").value = "";
    closeAllSheets();
    updateHomeScreen();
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

function populateSaleStockDropdown() {
  let selectBox = document.getElementById("saleStockSelect");
  let saleDatalist = document.getElementById("saleStockSuggestions");
  let stockDatalist = document.getElementById("existingStockDatalist");
  if (selectBox) {
    selectBox.textContent = "";
    let defOpt = document.createElement("option");
    defOpt.value = "CUSTOM";
    defOpt.textContent = "-- Or Type Item Below --";
    selectBox.appendChild(defOpt);
    for (let i = 0; i < stocks.length; i++) {
      let s = stocks[i];
      let opt = document.createElement("option");
      opt.value = String(i);
      opt.textContent = s.name + " (" + s.qty + " " + (s.unit || "units") + " @ UGX " + s.price.toLocaleString() + ")";
      selectBox.appendChild(opt);
    }
  }
  if (saleDatalist) {
    saleDatalist.textContent = "";
    for (let j = 0; j < stocks.length; j++) {
      let o = document.createElement("option");
      o.value = stocks[j].name;
      saleDatalist.appendChild(o);
    }
  }
  if (stockDatalist) {
    stockDatalist.textContent = "";
    for (let k = 0; k < stocks.length; k++) {
      let o2 = document.createElement("option");
      o2.value = stocks[k].name;
      stockDatalist.appendChild(o2);
    }
  }
}

function autoFillSaleItem() {
  let selectedIdx = document.getElementById("saleStockSelect").value;
  let qtyVal = parseFloat(document.getElementById("saleQty").value) || 1;
  let previewBox = document.getElementById("saleItemPreviewBox");
  let previewTxt = document.getElementById("saleItemPreviewText");

  if (selectedIdx !== "CUSTOM") {
    let item = stocks[parseInt(selectedIdx)];
    let uLabel = item.unit || "unit";
    document.getElementById("itemName").value = item.name;
    document.getElementById("itemAmount").value = Math.round(item.price * qtyVal);
    document.getElementById("itemCost").value = Math.round((item.cost || 0) * qtyVal);
    previewTxt.textContent = "";
    if (item.photo && item.photo !== "") {
      let im = document.createElement("img");
      im.src = item.photo;
      im.style.cssText = "width:34px; height:34px; border-radius:6px; object-fit:cover; vertical-align:middle; margin-right:8px;";
      previewTxt.appendChild(im);
    }
    let sp = document.createElement("span");
    sp.textContent = item.name + " — UGX " + item.price.toLocaleString() + "/" + uLabel + " (" + item.qty + " left)";
    previewTxt.appendChild(sp);
    previewBox.classList.remove("hidden");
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
    let matchedIndex = -1;

    if (cleanTyped.length >= 2) {
      for (let i = 0; i < stocks.length; i++) {
        let cleanStockName = normalizeItemKey(stocks[i].name);
        if (cleanStockName === cleanTyped || cleanStockName.indexOf(cleanTyped) === 0) {
          if (matchedIndex === -1) matchedIndex = i;
        }
      }
    }
    if (matchedIndex !== -1) {
      document.getElementById("saleStockSelect").value = String(matchedIndex);
      autoFillSaleItem();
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
    let itemCategory = businessType === "SERVICE" ? "Services" : (businessType === "POULTRY" ? "Poultry Products" : (businessType === "CATTLE" ? "Cattle & Dairy" : "General"));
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
      let selectedBatchId = "";
      let selectedTagId = "";

      if (businessType === "POULTRY") {
        let bSel = document.getElementById("salePoultryBatchSelect");
        if (bSel && bSel.value !== "") {
          selectedBatchId = bSel.value;
          if (itemInput.toLowerCase().indexOf("egg") === -1 && itemInput.toLowerCase().indexOf("manure") === -1) {
            for (let fIdx = 0; fIdx < poultryFlocks.length; fIdx++) {
              if (String(poultryFlocks[fIdx].id) === String(selectedBatchId)) {
                poultryFlocks[fIdx].birdsSold = (poultryFlocks[fIdx].birdsSold || 0) + qtySold;
                poultryFlocks[fIdx].aliveQty = Math.max(0, (poultryFlocks[fIdx].aliveQty || 0) - qtySold);
                localStorage.setItem("shopPoultryFlocks", JSON.stringify(poultryFlocks));
              }
            }
          }
        }
      }

      if (businessType === "CATTLE") {
        let cSel = document.getElementById("saleCattleTagSelect");
        if (cSel && cSel.value !== "") {
          selectedTagId = cSel.value;
          if (itemInput.toLowerCase().indexOf("live") !== -1) {
            for (let cIdx = 0; cIdx < cattleList.length; cIdx++) {
              if (cattleList[cIdx].tagId === selectedTagId) {
                cattleList[cIdx].status = "SOLD";
                localStorage.setItem("shopCattleList", JSON.stringify(cattleList));
              }
            }
          }
        }
      }

      sales.unshift({
        name: itemInput, staffName: staffInput, category: itemCategory, unit: itemUnit, qty: qtySold,
        stockIdx: stockIndexNum, poultryBatchId: selectedBatchId, cattleTagId: selectedTagId,
        amount: amountInput, cost: costInput, method: methodInput, recordedAt: nowStamp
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
      closeAllSheets();

      updateHomeScreen();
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
  let enteredPin = prompt("Enter 4-Digit Owner PIN to VOID '" + displayTitle + "' (UGX " + s.amount.toLocaleString() + "):");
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
    updateHomeScreen();
    updateStockScreen();
    updateSalesScreen();
  } else {
    alert("Access Denied: Only the Owner can void an entry.");
  }
}

function toggleProfitView() {
  if (showProfit) {
    showProfit = false;
    updateHomeScreen();
    updateReportsScreen();
  } else {
    let enteredPin = prompt("Enter 4-Digit Owner PIN to view Net Profit:");
    if (enteredPin === ownerPin) {
      showProfit = true;
      updateHomeScreen();
      updateReportsScreen();
    } else {
      alert("Wrong PIN.");
    }
  }
}

function updateSalesScreen() {
  calculateTotals();
  let listBox = document.getElementById("salesCardsList");
  listBox.textContent = "";
  let totalItemsCount = 0;
  let shownCount = 0;

  for (let i = 0; i < sales.length; i++) {
    let current = sales[i];
    totalItemsCount += (current.qty || 1);

    let matchesFilter = true;
    if (activeSalesFilter === "MOMO") matchesFilter = (current.method === "MTN" || current.method === "MOMO" || current.method === "AIRTEL");
    else if (activeSalesFilter === "CASH") matchesFilter = (current.method === "CASH");
    else if (activeSalesFilter === "CARD") matchesFilter = (current.method === "CARD" || current.method === "BANK");

    if (matchesFilter) {
      shownCount++;
      let safeName = current.name || "Entry";
      let safeTime = current.recordedAt || "Earlier";
      let qtyTag = current.isAgentTx ? current.txType : ("×" + (current.qty || 1) + (current.unit ? " " + current.unit : ""));
      let extraTag = (current.cattleTagId && current.cattleTagId !== "") ? (" • [" + current.cattleTagId + "]") : ((current.staffName && current.staffName !== "") ? (" • " + current.staffName) : "");
      let payLabel = current.method === "MTN" ? "MTN MoMo" : (current.method === "AIRTEL" ? "Airtel Money" : (current.method === "CARD" ? "Bank / Card" : "Cash"));

      let card = document.createElement("div");
      card.className = "item-card";

      let left = document.createElement("div");
      left.className = "item-card-left";
      let icon = document.createElement("div");
      icon.className = "item-icon-box";
      icon.textContent = safeName.charAt(0).toUpperCase();
      let info = document.createElement("div");
      let title = document.createElement("p");
      title.className = "item-card-title";
      title.textContent = safeName + " " + qtyTag;
      let sub = document.createElement("p");
      sub.className = "item-card-sub";
      sub.textContent = safeTime + extraTag;
      info.appendChild(title);
      info.appendChild(sub);
      left.appendChild(icon);
      left.appendChild(info);

      let right = document.createElement("div");
      right.className = "item-card-right";
      let priceP = document.createElement("p");
      priceP.className = "item-card-price";
      priceP.textContent = "UGX " + current.amount.toLocaleString();
      let payP = document.createElement("p");
      payP.className = "item-card-sub";
      payP.textContent = payLabel + " ";
      let voidBtn = document.createElement("button");
      voidBtn.className = "mini-btn bg-red";
      voidBtn.style.marginLeft = "4px";
      voidBtn.textContent = "Void";
      voidBtn.onclick = (function(idx) { return function() { voidSale(idx); }; })(i);
      payP.appendChild(voidBtn);
      right.appendChild(priceP);
      right.appendChild(payP);

      card.appendChild(left);
      card.appendChild(right);
      listBox.appendChild(card);
    }
  }

  if (businessType === "MOMO_AGENT") {
    document.getElementById("salesHeroLabel").textContent = "Net Commission Today";
    document.getElementById("salesHeroValue").textContent = "UGX " + agentGrossCommission.toLocaleString();
    document.getElementById("salesHeroSubLeft").textContent = "Deposits: UGX " + agentDepositsTotal.toLocaleString();
    document.getElementById("salesHeroSubRight").textContent = "Withdrawals: UGX " + agentWithdrawsTotal.toLocaleString();
  } else {
    document.getElementById("salesHeroLabel").textContent = "Today's Sales";
    document.getElementById("salesHeroValue").textContent = "UGX " + allSalesTotal.toLocaleString();
    document.getElementById("salesHeroSubLeft").textContent = sales.length + " Transactions today";
    document.getElementById("salesHeroSubRight").textContent = Math.round(totalItemsCount * 10) / 10 + " Items sold";
  }

  if (shownCount === 0) {
    let emptyCard = document.createElement("div");
    emptyCard.className = "stat-card";
    emptyCard.style.cssText = "text-align:center; color:#64748b;";
    emptyCard.textContent = "No sales recorded for this filter yet. Tap + New Sale below!";
    listBox.appendChild(emptyCard);
  }
}
function updateStaffPerformanceBoard() {
  let staffTotals = {};
  let staffCounts = {};
  for (let i = 0; i < sales.length; i++) {
    let s = sales[i];
    let sName = (s.staffName && s.staffName.trim() !== "") ? s.staffName.trim() : "General / Unassigned";
    staffTotals[sName] = (staffTotals[sName] || 0) + s.amount;
    staffCounts[sName] = (staffCounts[sName] || 0) + 1;
  }

  document.getElementById("staffHeroTotal").textContent = "UGX " + allSalesTotal.toLocaleString();
  document.getElementById("staffHeroCount").textContent = sales.length + " Services Completed";

  let box = document.getElementById("staffBreakdownCards");
  box.textContent = "";
  let names = Object.keys(staffTotals);
  if (names.length === 0) {
    let emptyCard = document.createElement("div");
    emptyCard.className = "stat-card";
    emptyCard.style.cssText = "text-align:center; color:#64748b;";
    emptyCard.textContent = "Record a service with a Staff Name to see performance breakdown here.";
    box.appendChild(emptyCard);
    return;
  }

  for (let j = 0; j < names.length; j++) {
    let name = names[j];
    let card = document.createElement("div");
    card.className = "item-card";
    let left = document.createElement("div");
    left.className = "item-card-left";
    let icon = document.createElement("div");
    icon.className = "item-icon-box";
    icon.textContent = name.charAt(0).toUpperCase();
    let info = document.createElement("div");
    let title = document.createElement("p");
    title.className = "item-card-title";
    title.textContent = name;
    let sub = document.createElement("p");
    sub.className = "item-card-sub";
    sub.textContent = staffCounts[name] + " client(s) served today";
    info.appendChild(title);
    info.appendChild(sub);
    left.appendChild(icon);
    left.appendChild(info);

    let right = document.createElement("div");
    right.className = "item-card-right";
    let priceP = document.createElement("p");
    priceP.className = "item-card-price";
    priceP.textContent = "UGX " + staffTotals[name].toLocaleString();
    right.appendChild(priceP);

    card.appendChild(left);
    card.appendChild(right);
    box.appendChild(card);
  }
}

function setStockFilter(filterCode, btnEl) {
  activeStockFilter = filterCode;
  let pills = document.querySelectorAll("#stockFilterPills .filter-pill");
  for (let i = 0; i < pills.length; i++) pills[i].classList.remove("active");
  if (btnEl) btnEl.classList.add("active");
  updateStockScreen();
}

function findMatchingStockIndex(rawName) {
  let cleanTarget = normalizeItemKey(rawName);
  let foundIndex = -1;
  if (cleanTarget !== "") {
    for (let i = 0; i < stocks.length; i++) {
      if (normalizeItemKey(stocks[i].name) === cleanTarget) foundIndex = i;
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
    hintBox.textContent = "Matched existing item: " + existing.name + " (" + existing.qty + " " + uLabel + " left). Saving will add onto it!";
    hintBox.classList.remove("hidden");
  } else {
    hintBox.classList.add("hidden");
  }
}

function finishSavingStockItem(itemClass, itemName, itemQty, itemCost, itemPrice, itemUnit, photoData) {
  let existingIdx = findMatchingStockIndex(itemName);
  if (existingIdx !== -1) {
    stocks[existingIdx].qty = Math.round((stocks[existingIdx].qty + itemQty) * 100) / 100;
    stocks[existingIdx].cost = itemCost;
    stocks[existingIdx].price = itemPrice;
    stocks[existingIdx].unit = itemUnit;
    stocks[existingIdx].category = itemClass;
    if (photoData !== "") stocks[existingIdx].photo = photoData;
  } else {
    stocks.unshift({ category: itemClass, name: itemName, unit: itemUnit, qty: itemQty, cost: itemCost, price: itemPrice, photo: photoData });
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
  closeAllSheets();

  updateHomeScreen();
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
    updateHomeScreen();
    updateStockScreen();
  }
}

function deleteStock(index) {
  let enteredPin = prompt("Enter Owner PIN to delete '" + stocks[index].name + "':");
  if (enteredPin === ownerPin) {
    stocks.splice(index, 1);
    localStorage.setItem("shopStocks", JSON.stringify(stocks));
    markDataChanged();
    updateHomeScreen();
    updateStockScreen();
  }
}
function updateStockScreen() {
  if (businessType === "SERVICE") {
    updateStaffPerformanceBoard();
    return;
  }
  calculateTotals();
  populateSaleStockDropdown();

  let searchText = document.getElementById("searchStockInput").value.toLowerCase();
  let listBox = document.getElementById("stockCardsList");
  listBox.textContent = "";
  let totalUnits = 0;
  let lowCount = 0;

  for (let i = 0; i < stocks.length; i++) {
    let s = stocks[i];
    totalUnits += (s.qty || 0);
    if (s.qty <= 3) lowCount++;

    let itemClass = s.category || "General";
    let itemUnit = s.unit || "units";
    let matchesSearch = (s.name.toLowerCase().indexOf(searchText) !== -1 || itemClass.toLowerCase().indexOf(searchText) !== -1);
    let matchesPill = true;
    if (activeStockFilter === "LOW") matchesPill = (s.qty <= 3);
    if (activeStockFilter === "IN_STOCK") matchesPill = (s.qty > 3);

    if (matchesSearch && matchesPill) {
      let itemTotalVal = Math.round(s.qty * s.price);
      let card = document.createElement("div");
      card.className = "item-card";

      let left = document.createElement("div");
      left.className = "item-card-left";
      let icon = document.createElement("div");
      icon.className = "item-icon-box";
      if (s.photo && s.photo !== "") {
        let im = document.createElement("img");
        im.src = s.photo;
        im.alt = "Photo";
        icon.appendChild(im);
      } else {
        icon.textContent = s.name.charAt(0).toUpperCase();
      }

      let info = document.createElement("div");
      let title = document.createElement("p");
      title.className = "item-card-title";
      title.textContent = s.name;
      let sub = document.createElement("p");
      sub.className = "item-card-sub";
      sub.textContent = s.qty + " " + itemUnit + " in stock • UGX " + s.price.toLocaleString() + " / " + itemUnit;

      let btnRow = document.createElement("div");
      btnRow.style.marginTop = "4px";
      let rBtn = document.createElement("button");
      rBtn.className = "mini-btn";
      rBtn.textContent = "+ Restock";
      rBtn.onclick = (function(idx) { return function() { restockItem(idx); }; })(i);
      let dBtn = document.createElement("button");
      dBtn.className = "mini-btn bg-red";
      dBtn.textContent = "Del";
      dBtn.onclick = (function(idx) { return function() { deleteStock(idx); }; })(i);
      btnRow.appendChild(rBtn);
      btnRow.appendChild(dBtn);

      info.appendChild(title);
      info.appendChild(sub);
      info.appendChild(btnRow);
      left.appendChild(icon);
      left.appendChild(info);

      let right = document.createElement("div");
      right.className = "item-card-right";
      let badge = document.createElement("span");
      badge.className = s.qty <= 3 ? "status-badge-low" : "status-badge-ok";
      badge.textContent = s.qty <= 3 ? "• Low Stock" : "In Stock";
      let priceP = document.createElement("p");
      priceP.className = "item-card-price";
      priceP.style.marginTop = "3px";
      priceP.textContent = "UGX " + itemTotalVal.toLocaleString();
      let valSub = document.createElement("p");
      valSub.className = "item-card-sub";
      valSub.textContent = "Total Value";

      right.appendChild(badge);
      right.appendChild(priceP);
      right.appendChild(valSub);

      card.appendChild(left);
      card.appendChild(right);
      listBox.appendChild(card);
    }
  }

  if (businessType === "CATTLE") {
    let activeCows = 0;
    let alertCows = 0;
    for (let c = 0; c < cattleList.length; c++) {
      if (cattleList[c].status === "ACTIVE") activeCows++;
      if (cattleList[c].status === "TREATMENT" || cattleList[c].status === "ALERT") alertCows++;
    }
    document.getElementById("stockHeroLabel").textContent = "Total Cattle in Herd";
    document.getElementById("stockHeroValue").textContent = cattleList.length + " Animals";
    document.getElementById("stockHeroSubLeft").textContent = activeCows + " Healthy / Active";
    document.getElementById("stockHeroSubRight").textContent = alertCows + " Sick / Alert";
    document.getElementById("stockLowCountBadge").textContent = alertCows > 0 ? (alertCows + " Sick / Alert") : "";
  } else {
    document.getElementById("stockHeroValue").textContent = Math.round(totalUnits * 10) / 10 + " units";
    document.getElementById("stockHeroSubLeft").textContent = stocks.length + " Product Types";
    document.getElementById("stockHeroSubRight").textContent = "UGX " + totalExpectedStockSales.toLocaleString() + " Value";
    document.getElementById("stockLowCountBadge").textContent = lowCount > 0 ? (lowCount + " Low Stock Alerts") : "";
  }

  let emptySampleBox = document.getElementById("emptySampleStarterBox");
  if (emptySampleBox) {
    if (stocks.length === 0 && poultryFlocks.length === 0 && cattleList.length === 0) {
      emptySampleBox.classList.remove("hidden");
    } else {
      emptySampleBox.classList.add("hidden");
    }
  }

  if (businessType === "POULTRY") renderPoultryFlocks();
  if (businessType === "CATTLE") renderCattleHerd();
}

function loadSampleStarterData() {
  if (businessType === "CATTLE") {
    cattleList = [
      {
        tagId: "UG-TAG-04", name: "Bella", breed: "Friesian", purpose: "DAIRY", status: "ACTIVE",
        initWeight: 350, currentWeight: 460, purchasePrice: 1800000,
        acquiredDate: "2026-01-12", totalMilkLiters: 4250,
        healthLog: [{ type: "Deworming & FMD Vaccine", cost: 110000, date: "14 Mar 2026" }],
        expenseLog: [
          { category: "Initial Purchase Price", amount: 1800000, date: "12 Jan 2026" },
          { category: "Dairy Meal / Silage / Hay", amount: 950000, date: "Ongoing" },
          { category: "Acaricides & Tick Control (Herd Split)", amount: 140000, date: "Ongoing" },
          { category: "Veterinary Drugs & Deworming", amount: 110000, date: "Ongoing" },
          { category: "Mineral Salt Licks & Supplements", amount: 60000, date: "Ongoing" }
        ]
      },
      {
        tagId: "UG-TAG-09", name: "Simba", breed: "Boran", purpose: "BEEF", status: "TREATMENT",
        initWeight: 220, currentWeight: 345, purchasePrice: 950000,
        acquiredDate: "2026-04-10", totalMilkLiters: 0,
        healthLog: [{ type: "East Coast Fever Treatment", cost: 85000, date: "10 Dec 2026" }],
        expenseLog: [
          { category: "Initial Purchase Price", amount: 950000, date: "10 Apr 2026" },
          { category: "Fattening Concentrates & Hay", amount: 380000, date: "Ongoing" },
          { category: "East Coast Fever Treatment", amount: 85000, date: "10 Dec 2026" }
        ]
      }
    ];
    localStorage.setItem("shopCattleList", JSON.stringify(cattleList));
    populateCattleTagDropdown();
  } else if (businessType === "POULTRY") {
    let bId = "BATCH-" + Date.now();
    poultryFlocks.push({
      id: bId, name: "House 1 — Broilers", birdType: "BROILER", status: "ACTIVE",
      startQty: 300, aliveQty: 296, deadQty: 4, birdsSold: 0, chickCost: 750000,
      expenseLog: [
        { category: "Day-Old Chicks", amount: 750000, date: "Day 1" },
        { category: "Starter & Grower Feed", amount: 420000, date: "Week 2" },
        { category: "Vaccines & Charcoal", amount: 65000, date: "Week 2" }
      ],
      startDate: new Date(Date.now() - 14 * 86400000).toISOString().split("T")[0],
      doneVaccines: ["Day 1: Marek's & Infectious Bronchitis", "Day 7: Newcastle Disease (Lasota)"]
    });
    localStorage.setItem("shopPoultryFlocks", JSON.stringify(poultryFlocks));
    stocks = [
      { category: "Eggs & Trays", name: "Tray of Fresh Eggs (30)", unit: "Tray", qty: 24, cost: 9500, price: 12000, photo: "" },
      { category: "Broiler Chicken", name: "Dressed Broiler Chicken", unit: "Bird", qty: 45, cost: 11000, price: 15000, photo: "" }
    ];
  } else {
    stocks = [
      { category: "Food & Dry Goods", name: "Maize Flour 5kg", unit: "Bag", qty: 34, cost: 6000, price: 7000, photo: "" },
      { category: "Food & Dry Goods", name: "Cooking Oil 2L", unit: "Litre", qty: 12, cost: 8200, price: 9500, photo: "" },
      { category: "Food & Dry Goods", name: "Sugar 1kg", unit: "kg", qty: 3, cost: 1600, price: 2000, photo: "" },
      { category: "Soap & Cleaning", name: "Bar Soap", unit: "Bar", qty: 2, cost: 800, price: 1000, photo: "" }
    ];
  }
  localStorage.setItem("shopStocks", JSON.stringify(stocks));
  markDataChanged();
  advanceTourTo(2);
  populatePoultryBatchDropdown();
  updateHomeScreen();
  updateStockScreen();
  updateSalesScreen();
}
function getFlockAgeDays(startDateStr) {
  if (!startDateStr) return 0;
  let diffDays = Math.floor((Date.now() - new Date(startDateStr).getTime()) / 86400000);
  return diffDays >= 0 ? diffDays : 0;
}

function getPoultrySummaryStats() {
  let totalAlive = 0, totalStart = 0, totalDead = 0, totalFeedCost = 0;
  for (let i = 0; i < poultryFlocks.length; i++) {
    let f = poultryFlocks[i];
    totalAlive += (f.aliveQty || 0);
    totalStart += (f.startQty || 0);
    totalDead += (f.deadQty || 0);
    let logList = f.expenseLog || new Array();
    for (let k = 0; k < logList.length; k++) totalFeedCost += (logList[k].amount || 0);
  }
  let mortRate = totalStart > 0 ? ((totalDead / totalStart) * 100).toFixed(1) : "0.0";
  return { totalAlive: totalAlive, totalStart: totalStart, totalDead: totalDead, mortRate: mortRate, totalFeedCost: totalFeedCost };
}

function populatePoultryBatchDropdown() {
  let sel = document.getElementById("salePoultryBatchSelect");
  if (!sel) return;
  sel.textContent = "";
  let activeCount = 0;
  for (let i = 0; i < poultryFlocks.length; i++) {
    let f = poultryFlocks[i];
    if (f.status !== "CLOSED") {
      activeCount++;
      let opt = document.createElement("option");
      opt.value = String(f.id);
      opt.textContent = f.name + " (" + f.aliveQty + " live birds)";
      sel.appendChild(opt);
    }
  }
  if (activeCount === 0) {
    let opt = document.createElement("option");
    opt.value = "";
    opt.textContent = "-- Create a Flock Batch First --";
    sel.appendChild(opt);
  }
}

function addPoultryFlock() {
  let fName = document.getElementById("poultryFlockName").value.trim();
  let fType = document.getElementById("poultryBirdType").value;
  let fQty = parseInt(document.getElementById("poultryStartQty").value);
  let fCost = parseInt(document.getElementById("poultryChickCost").value) || 0;
  let fDate = document.getElementById("poultryStartDate").value || new Date().toISOString().split("T")[0];

  if (fName !== "" && !isNaN(fQty) && fQty > 0) {
    let batchId = "BATCH-" + Date.now();
    poultryFlocks.unshift({
      id: batchId, name: fName, birdType: fType, status: "ACTIVE",
      startQty: fQty, aliveQty: fQty, deadQty: 0, birdsSold: 0, chickCost: fCost,
      expenseLog: fCost > 0 ? [{ category: "Day-Old Chicks", amount: fCost, date: fDate }] : new Array(),
      startDate: fDate, doneVaccines: new Array()
    });
    if (fCost > 0) {
      expenses.unshift({ reason: "[" + fName + "] Day-Old Chicks (" + fQty + ")", amount: fCost, time: getCurrentDateTime(), poultryBatchId: batchId });
      localStorage.setItem("shopExpenses", JSON.stringify(expenses));
    }
    localStorage.setItem("shopPoultryFlocks", JSON.stringify(poultryFlocks));
    markDataChanged();
    closeAllSheets();
    populatePoultryBatchDropdown();
    updateHomeScreen();
    updateStockScreen();
  } else {
    alert("Please enter Batch Name and Number of Chicks.");
  }
}

function logFlockMortality(idx) {
  let f = poultryFlocks[idx];
  if (f.status === "CLOSED") return alert("This batch is already closed.");
  let deadNum = parseInt(prompt("How many birds died today in '" + f.name + "'?"));
  if (!isNaN(deadNum) && deadNum > 0) {
    f.deadQty = (f.deadQty || 0) + deadNum;
    f.aliveQty = Math.max(0, (f.aliveQty || 0) - deadNum);
    localStorage.setItem("shopPoultryFlocks", JSON.stringify(poultryFlocks));
    markDataChanged();
    populatePoultryBatchDropdown();
    updateHomeScreen();
    renderPoultryFlocks();
  }
}

function logBatchExpense(idx) {
  let f = poultryFlocks[idx];
  if (f.status === "CLOSED") return alert("This batch is already closed.");
  let catChoice = prompt("Type Expense Category (Feed, Vaccines, Charcoal, or Medicine):", "Feed");
  if (!catChoice) return;
  let cost = parseInt(prompt("Amount spent on " + catChoice + " in UGX:"));
  if (!isNaN(cost) && cost > 0) {
    if (!f.expenseLog) f.expenseLog = new Array();
    f.expenseLog.push({ category: catChoice.trim(), amount: cost, date: getCurrentDateTime() });
    if (catChoice.toLowerCase().indexOf("feed") !== -1) {
      poultryFeedBagsUsed += 1;
      localStorage.setItem("shopPoultryFeedBagsUsed", String(poultryFeedBagsUsed));
    }
    expenses.unshift({ reason: "[" + f.name + "] " + catChoice.trim(), amount: cost, time: getCurrentDateTime(), poultryBatchId: f.id });
    localStorage.setItem("shopExpenses", JSON.stringify(expenses));
    localStorage.setItem("shopPoultryFlocks", JSON.stringify(poultryFlocks));
    markDataChanged();
    renderPoultryFlocks();
  }
}

function logDailyEggCollection() {
  let trays = parseInt(document.getElementById("poultryEggsInput").value);
  if (!isNaN(trays) && trays > 0) {
    poultryEggsCollected += trays;
    localStorage.setItem("shopPoultryEggsCollected", String(poultryEggsCollected));
    finishSavingStockItem("Eggs & Trays", "Tray of Fresh Eggs (30)", trays, 9500, 12000, "Tray", "");
    document.getElementById("poultryEggsInput").value = "";
  }
}

function closePoultryBatch(idx) {
  let f = poultryFlocks[idx];
  if (confirm("Close '" + f.name + "' and lock its final Profit & Loss numbers?")) {
    f.status = "CLOSED";
    f.closedDate = getCurrentDateTime();
    localStorage.setItem("shopPoultryFlocks", JSON.stringify(poultryFlocks));
    markDataChanged();
    populatePoultryBatchDropdown();
    renderPoultryFlocks();
    generateBatchReport(idx);
  }
}

function generateBatchReport(idx) {
  openPage("MORE");
  let selEl = document.getElementById("reportSubjectSelect");
  if (selEl) selEl.value = String(idx);
  updateReportsScreen();
}

function renderPoultryFlocks() {
  let container = document.getElementById("poultryFlockList");
  if (!container) return;
  container.textContent = "";
  let searchText = document.getElementById("searchStockInput").value.toLowerCase();

  for (let i = 0; i < poultryFlocks.length; i++) {
    let f = poultryFlocks[i];
    let isClosed = f.status === "CLOSED";
    let matchesSearch = f.name.toLowerCase().indexOf(searchText) !== -1;
    let matchesPill = true;
    if (activeStockFilter === "IN_STOCK") matchesPill = (!isClosed && f.aliveQty > 10);
    if (activeStockFilter === "LOW") matchesPill = (isClosed || f.aliveQty <= 10);

    if (matchesSearch && matchesPill) {
      let ageDays = getFlockAgeDays(f.startDate);
      let card = document.createElement("div");
      card.className = "item-card";

      let left = document.createElement("div");
      left.className = "item-card-left";
      let icon = document.createElement("div");
      icon.className = "item-icon-box";
      icon.textContent = "🐔";

      let info = document.createElement("div");
      let title = document.createElement("p");
      title.className = "item-card-title";
      title.textContent = f.name + " ";
      let badge = document.createElement("span");
      badge.className = isClosed ? "status-badge-low" : "status-badge-ok";
      badge.textContent = isClosed ? "CLOSED" : ("ACTIVE • Week " + Math.floor(ageDays / 7));
      title.appendChild(badge);

      let sub = document.createElement("p");
      sub.className = "item-card-sub";
      sub.textContent = "Start: " + f.startQty + " • Live: " + f.aliveQty + " • Dead: " + (f.deadQty || 0) + " • Sold: " + (f.birdsSold || 0);

      let btnRow = document.createElement("div");
      btnRow.style.cssText = "margin-top:6px; display:flex; flex-wrap:wrap; gap:4px;";
      if (isClosed) {
        let repBtn = document.createElement("button");
        repBtn.className = "mini-btn";
        repBtn.textContent = "View Final P&L Report";
        repBtn.onclick = (function(idx) { return function() { generateBatchReport(idx); }; })(i);
        btnRow.appendChild(repBtn);
      } else {
        let expBtn = document.createElement("button");
        expBtn.className = "mini-btn";
        expBtn.textContent = "+ Expense (Feed/Meds)";
        expBtn.onclick = (function(idx) { return function() { logBatchExpense(idx); }; })(i);

        let dthBtn = document.createElement("button");
        dthBtn.className = "mini-btn bg-red";
        dthBtn.textContent = "- Death";
        dthBtn.onclick = (function(idx) { return function() { logFlockMortality(idx); }; })(i);

        let rptBtn = document.createElement("button");
        rptBtn.className = "mini-btn bg-green";
        rptBtn.textContent = "Report";
        rptBtn.onclick = (function(idx) { return function() { generateBatchReport(idx); }; })(i);

        let clsBtn = document.createElement("button");
        clsBtn.className = "mini-btn";
        clsBtn.textContent = "Close Batch";
        clsBtn.onclick = (function(idx) { return function() { closePoultryBatch(idx); }; })(i);

        btnRow.appendChild(expBtn);
        btnRow.appendChild(dthBtn);
        btnRow.appendChild(rptBtn);
        btnRow.appendChild(clsBtn);
      }

      info.appendChild(title);
      info.appendChild(sub);
      info.appendChild(btnRow);
      left.appendChild(icon);
      left.appendChild(info);
      card.appendChild(left);
      container.appendChild(card);
    }
  }
}

const UGANDA_VACCINE_PLAN = [
  { day: 1, title: "Day 1: Marek's & Infectious Bronchitis" },
  { day: 7, title: "Day 7: Newcastle Disease (Lasota)" },
  { day: 14, title: "Day 14: Gumboro (IBD — 1st Dose)" },
  { day: 21, title: "Day 21: Newcastle & Gumboro Booster" },
  { day: 42, title: "Week 6: Fowl Pox & Deworming" }
];

function toggleFlockVaccine(flockIdx, vacTitle) {
  let f = poultryFlocks[flockIdx];
  if (!f.doneVaccines) f.doneVaccines = new Array();
  let pos = f.doneVaccines.indexOf(vacTitle);
  if (pos === -1) {
    f.doneVaccines.push(vacTitle);
    let medCost = parseInt(prompt("Vaccine marked DONE! Enter vaccine cost in UGX (or 0):")) || 0;
    if (medCost > 0) {
      if (!f.expenseLog) f.expenseLog = new Array();
      f.expenseLog.push({ category: "Vaccine: " + vacTitle, amount: medCost, date: getCurrentDateTime() });
      expenses.unshift({ reason: "[" + f.name + "] Vaccine: " + vacTitle, amount: medCost, time: getCurrentDateTime(), poultryBatchId: f.id });
      localStorage.setItem("shopExpenses", JSON.stringify(expenses));
    }
  } else {
    f.doneVaccines.splice(pos, 1);
  }
  localStorage.setItem("shopPoultryFlocks", JSON.stringify(poultryFlocks));
  markDataChanged();
  renderPoultryVaccines();
}

function renderPoultryVaccines() {
  let container = document.getElementById("poultryVaccineList");
  if (!container) return;
  container.textContent = "";

  if (poultryFlocks.length === 0) {
    let emptyCard = document.createElement("div");
    emptyCard.className = "stat-card";
    emptyCard.style.cssText = "font-size:12px; color:#64748b;";
    emptyCard.textContent = "Add a chicken flock in the Flock tab to generate its automatic vaccination timetable.";
    container.appendChild(emptyCard);
    return;
  }

  for (let i = 0; i < poultryFlocks.length; i++) {
    let f = poultryFlocks[i];
    let ageDays = getFlockAgeDays(f.startDate);
    let sec = document.createElement("div");
    sec.className = "form-section";
    let hdr = document.createElement("strong");
    hdr.textContent = f.name + " (Day " + ageDays + ")";
    sec.appendChild(hdr);

    for (let v = 0; v < UGANDA_VACCINE_PLAN.length; v++) {
      let vac = UGANDA_VACCINE_PLAN[v];
      let isDone = (f.doneVaccines || new Array()).indexOf(vac.title) !== -1;
      let row = document.createElement("div");
      row.style.cssText = "padding:5px 0; border-bottom:1px solid #f1f5f9; font-size:12px;";
      let badge = document.createElement("span");
      badge.className = isDone ? "status-badge-ok" : (ageDays >= vac.day ? "status-badge-low" : "step-pill");
      badge.textContent = isDone ? "DONE" : (ageDays >= vac.day ? "DUE" : "Upcoming");
      let txt = document.createElement("span");
      txt.textContent = " " + vac.title + " ";
      let btn = document.createElement("button");
      btn.className = "mini-btn";
      btn.textContent = isDone ? "Undo" : "Done";
      btn.onclick = (function(fIdx, vTitle) { return function() { toggleFlockVaccine(fIdx, vTitle); }; })(i, vac.title);
      row.appendChild(badge);
      row.appendChild(txt);
      row.appendChild(btn);
      sec.appendChild(row);
    }
    container.appendChild(sec);
  }
}
function populateCattleTagDropdown() {
  let sel = document.getElementById("saleCattleTagSelect");
  if (!sel) return;
  sel.textContent = "";
  let defOpt = document.createElement("option");
  defOpt.value = "HERD";
  defOpt.textContent = "-- General Herd / Bulk Milk --";
  sel.appendChild(defOpt);
  for (let i = 0; i < cattleList.length; i++) {
    let c = cattleList[i];
    if (c.status !== "SOLD") {
      let opt = document.createElement("option");
      opt.value = c.tagId;
      opt.textContent = c.tagId + " — " + c.name + " (" + c.breed + " • " + c.purpose + ")";
      sel.appendChild(opt);
    }
  }
}

function addCattleAnimal() {
  let tagId = document.getElementById("cattleTagId").value.trim().toUpperCase();
  let cName = document.getElementById("cattleName").value.trim();
  let cBreed = document.getElementById("cattleBreed").value;
  let cPurpose = document.getElementById("cattlePurpose").value;
  let initW = parseFloat(document.getElementById("cattleInitWeight").value) || 0;
  let pPrice = parseInt(document.getElementById("cattlePurchasePrice").value) || 0;
  let acqDate = document.getElementById("cattleAcquiredDate").value || new Date().toISOString().split("T")[0];

  if (tagId !== "" && cName !== "") {
    for (let i = 0; i < cattleList.length; i++) {
      if (cattleList[i].tagId === tagId) return alert("Ear Tag '" + tagId + "' already exists!");
    }
    cattleList.unshift({
      tagId: tagId, name: cName, breed: cBreed, purpose: cPurpose, status: "ACTIVE",
      initWeight: initW, currentWeight: initW, purchasePrice: pPrice, acquiredDate: acqDate,
      totalMilkLiters: 0, healthLog: new Array(),
      expenseLog: pPrice > 0 ? [{ category: "Initial Purchase Price", amount: pPrice, date: acqDate }] : new Array()
    });
    if (pPrice > 0) {
      expenses.unshift({ reason: "[" + tagId + " " + cName + "] Purchase Price", amount: pPrice, time: getCurrentDateTime(), cattleTagId: tagId });
      localStorage.setItem("shopExpenses", JSON.stringify(expenses));
    }
    localStorage.setItem("shopCattleList", JSON.stringify(cattleList));
    markDataChanged();
    closeAllSheets();
    populateCattleTagDropdown();
    updateHomeScreen();
    updateStockScreen();
  } else {
    alert("Please enter both a unique Ear Tag ID and Animal Name.");
  }
}

function logCattleProduction(idx) {
  let c = cattleList[idx];
  if (c.purpose === "DAIRY") {
    let liters = parseFloat(prompt("Enter Milk Yield (Liters) produced by " + c.tagId + " (" + c.name + "):"));
    if (!isNaN(liters) && liters > 0) {
      c.totalMilkLiters = Math.round(((c.totalMilkLiters || 0) + liters) * 10) / 10;
      localStorage.setItem("shopCattleList", JSON.stringify(cattleList));
      markDataChanged();
      renderCattleHerd();
    }
  } else {
    let newW = parseFloat(prompt("Enter Current Weight (kg) for " + c.tagId + " (Previous: " + c.currentWeight + " kg):"));
    if (!isNaN(newW) && newW > 0) {
      c.currentWeight = newW;
      localStorage.setItem("shopCattleList", JSON.stringify(cattleList));
      markDataChanged();
      renderCattleHerd();
    }
  }
}

function logCattleHealth(idx) {
  let c = cattleList[idx];
  let txType = prompt("Treatment / Vaccination Type (Deworming, Tick Spraying, East Coast Fever, FMD):", "Tick Spraying");
  if (!txType) return;
  let cost = parseInt(prompt("Veterinary / Drug Cost in UGX (or 0):")) || 0;
  let flagSick = confirm("Is " + c.name + " currently Sick / Under Treatment? (Tap OK for Sick/Alert, Cancel for Healthy/Active)");
  c.status = flagSick ? "TREATMENT" : "ACTIVE";
  if (!c.healthLog) c.healthLog = new Array();
  c.healthLog.push({ type: txType.trim(), cost: cost, date: getCurrentDateTime() });
  if (cost > 0) {
    if (!c.expenseLog) c.expenseLog = new Array();
    c.expenseLog.push({ category: "Vet / Health: " + txType.trim(), amount: cost, date: getCurrentDateTime() });
    expenses.unshift({ reason: "[" + c.tagId + "] " + txType.trim(), amount: cost, time: getCurrentDateTime(), cattleTagId: c.tagId });
    localStorage.setItem("shopExpenses", JSON.stringify(expenses));
  }
  localStorage.setItem("shopCattleList", JSON.stringify(cattleList));
  markDataChanged();
  updateHomeScreen();
  renderCattleHerd();
}

function logCattleExpense(idx) {
  let c = cattleList[idx];
  let cat = prompt("Expense Category (Dairy Meal / Silage / Hay, Acaricide, Salt Lick, Other):", "Dairy Meal / Silage / Hay");
  if (!cat) return;
  let amt = parseInt(prompt("Total Amount Spent in UGX:"));
  if (!isNaN(amt) && amt > 0) {
    let splitHerd = cattleList.length > 1 && confirm("Split this UGX " + amt.toLocaleString() + " expense equally across all " + cattleList.length + " cattle? (Cancel to charge only " + c.tagId + ")");
    if (splitHerd) {
      let share = Math.round(amt / cattleList.length);
      for (let i = 0; i < cattleList.length; i++) {
        if (!cattleList[i].expenseLog) cattleList[i].expenseLog = new Array();
        cattleList[i].expenseLog.push({ category: cat.trim() + " (Herd Split)", amount: share, date: getCurrentDateTime() });
      }
      expenses.unshift({ reason: "[HERD SPLIT] " + cat.trim(), amount: amt, time: getCurrentDateTime(), cattleTagId: "HERD" });
    } else {
      if (!c.expenseLog) c.expenseLog = new Array();
      c.expenseLog.push({ category: cat.trim(), amount: amt, date: getCurrentDateTime() });
      expenses.unshift({ reason: "[" + c.tagId + "] " + cat.trim(), amount: amt, time: getCurrentDateTime(), cattleTagId: c.tagId });
    }
    localStorage.setItem("shopExpenses", JSON.stringify(expenses));
    localStorage.setItem("shopCattleList", JSON.stringify(cattleList));
    markDataChanged();
    renderCattleHerd();
  }
}

function generateCattleReport(idx) {
  openPage("MORE");
  let selEl = document.getElementById("reportSubjectSelect");
  if (selEl) selEl.value = String(idx);
  updateReportsScreen();
}

function renderCattleHerd() {
  let container = document.getElementById("cattleAnimalsList");
  if (!container) return;
  container.textContent = "";
  let searchText = document.getElementById("searchStockInput").value.toLowerCase();

  for (let i = 0; i < cattleList.length; i++) {
    let c = cattleList[i];
    let isAlert = (c.status === "TREATMENT" || c.status === "ALERT");
    let matchesSearch = (c.tagId.toLowerCase().indexOf(searchText) !== -1 || c.name.toLowerCase().indexOf(searchText) !== -1 || c.breed.toLowerCase().indexOf(searchText) !== -1);
    let matchesPill = true;
    if (activeStockFilter === "IN_STOCK") matchesPill = (c.status === "ACTIVE");
    if (activeStockFilter === "LOW") matchesPill = isAlert;

    if (matchesSearch && matchesPill) {
      let card = document.createElement("div");
      card.className = "item-card";

      let left = document.createElement("div");
      left.className = "item-card-left";
      let icon = document.createElement("div");
      icon.className = "item-icon-box";
      icon.textContent = "🐄";

      let info = document.createElement("div");
      let title = document.createElement("p");
      title.className = "item-card-title";
      title.textContent = c.tagId + " — " + c.name + " ";
      let badge = document.createElement("span");
      badge.className = c.status === "SOLD" ? "step-pill" : (isAlert ? "status-badge-low" : "status-badge-ok");
      badge.textContent = c.status === "SOLD" ? "SOLD" : (isAlert ? ("• " + c.status) : "Healthy / Active");
      title.appendChild(badge);

      let sub = document.createElement("p");
      sub.className = "item-card-sub";
      sub.textContent = c.breed + " (" + c.purpose + ") • " + c.currentWeight + " kg" + (c.purpose === "DAIRY" ? (" • " + (c.totalMilkLiters || 0) + " L milk") : "");

      let btnRow = document.createElement("div");
      btnRow.style.cssText = "margin-top:6px; display:flex; flex-wrap:wrap; gap:4px;";

      let pBtn = document.createElement("button");
      pBtn.className = "mini-btn";
      pBtn.textContent = c.purpose === "DAIRY" ? "+ Milk (L)" : "+ Weight (kg)";
      pBtn.onclick = (function(idx) { return function() { logCattleProduction(idx); }; })(i);

      let hBtn = document.createElement("button");
      hBtn.className = "mini-btn bg-red";
      hBtn.textContent = "+ Vet / Alert";
      hBtn.onclick = (function(idx) { return function() { logCattleHealth(idx); }; })(i);

      let eBtn = document.createElement("button");
      eBtn.className = "mini-btn";
      eBtn.textContent = "+ Expense";
      eBtn.onclick = (function(idx) { return function() { logCattleExpense(idx); }; })(i);

      let rBtn = document.createElement("button");
      rBtn.className = "mini-btn bg-green";
      rBtn.textContent = "P&L Report";
      rBtn.onclick = (function(idx) { return function() { generateCattleReport(idx); }; })(i);

      btnRow.appendChild(pBtn);
      btnRow.appendChild(hBtn);
      btnRow.appendChild(eBtn);
      btnRow.appendChild(rBtn);

      info.appendChild(title);
      info.appendChild(sub);
      info.appendChild(btnRow);
      left.appendChild(icon);
      left.appendChild(info);
      card.appendChild(left);
      container.appendChild(card);
    }
  }
}
function openAddWorkerModal() {
  let wName = prompt("Worker Full Name (e.g. Kato Emmanuel):");
  if (!wName || wName.trim() === "") return;
  let wRole = prompt("Role / Position (e.g. Herdsman, Poultry Attendant, Shopkeeper, Cashier):", "Attendant") || "Staff";
  let wPhone = prompt("Worker Phone / MoMo Number (e.g. 0772123456):", "") || "";
  let wSalary = parseInt(prompt("Monthly Salary in UGX (e.g. 250000):")) || 0;

  workersList.unshift({
    id: "WRK-" + Date.now(), name: wName.trim(), role: wRole.trim(), phone: wPhone.trim(),
    monthlySalary: wSalary, totalPaidThisMonth: 0, lastPaidDate: "Not yet paid", status: "ACTIVE"
  });
  localStorage.setItem("shopWorkersList", JSON.stringify(workersList));
  markDataChanged();
  renderWorkersSection();
  updateReportsScreen();
}

function payWorkerSalary(idx) {
  let w = workersList[idx];
  let defaultAmt = w.monthlySalary > 0 ? w.monthlySalary : "";
  let payAmt = parseInt(prompt("Enter Salary or Advance Amount to pay " + w.name + " (Monthly Salary: UGX " + w.monthlySalary.toLocaleString() + "):", defaultAmt));
  if (isNaN(payAmt) || payAmt <= 0) return;

  let payNote = prompt("Payment Note (e.g. Full Salary Dec 2026, Salary Advance, Food Allowance):", "Salary Payment") || "Salary Payment";
  let stamp = getCurrentDateTime();

  w.totalPaidThisMonth = (w.totalPaidThisMonth || 0) + payAmt;
  w.lastPaidDate = stamp;
  localStorage.setItem("shopWorkersList", JSON.stringify(workersList));

  if (businessType === "CATTLE" && cattleList.length > 0 && confirm("Split this UGX " + payAmt.toLocaleString() + " worker salary across your " + cattleList.length + " cattle so it reflects in each cow's Livestock P&L Report?")) {
    let share = Math.round(payAmt / cattleList.length);
    for (let i = 0; i < cattleList.length; i++) {
      if (!cattleList[i].expenseLog) cattleList[i].expenseLog = new Array();
      cattleList[i].expenseLog.push({ category: "Worker Salary: " + w.name + " (Herd Split)", amount: share, date: stamp });
    }
    localStorage.setItem("shopCattleList", JSON.stringify(cattleList));
  }

  expenses.unshift({ reason: "Salary (" + w.name + " - " + w.role + "): " + payNote, amount: payAmt, time: stamp });
  localStorage.setItem("shopExpenses", JSON.stringify(expenses));
  markDataChanged();
  updateHomeScreen();
  updateReportsScreen();

  if (w.phone !== "" && confirm("Salary recorded in Expenses! Send WhatsApp payment confirmation to " + w.name + "?")) {
    let waPhone = formatUgandaWhatsAppNumber(w.phone);
    let msg = encodeURIComponent("Hello " + w.name + ", payment of *UGX " + payAmt.toLocaleString() + "* (" + payNote + ") from *" + businessName + "* has been recorded on " + stamp + ". Thank you!");
    window.open("https://wa.me/" + waPhone + "?text=" + msg, "_blank");
  }
}

function removeWorker(idx) {
  let w = workersList[idx];
  if (prompt("Enter 4-Digit Owner PIN to remove worker '" + w.name + "':") === ownerPin) {
    workersList.splice(idx, 1);
    localStorage.setItem("shopWorkersList", JSON.stringify(workersList));
    markDataChanged();
    renderWorkersSection();
    updateReportsScreen();
  }
}

function renderWorkersSection() {
  let listEl = document.getElementById("workersCardsList");
  let countEl = document.getElementById("activeWorkersCount");
  let totalEl = document.getElementById("monthlyPayrollTotal");
  if (!listEl) return;

  listEl.textContent = "";
  let totalMonthly = 0;

  if (workersList.length === 0) {
    let emptyP = document.createElement("p");
    emptyP.style.cssText = "font-size:12px; color:#64748b; margin:4px 0;";
    emptyP.textContent = "No workers added yet. Tap + Add Worker to track staff & salaries.";
    listEl.appendChild(emptyP);
  } else {
    for (let i = 0; i < workersList.length; i++) {
      let w = workersList[i];
      totalMonthly += (w.monthlySalary || 0);

      let card = document.createElement("div");
      card.className = "item-card";
      card.style.marginBottom = "6px";

      let left = document.createElement("div");
      left.className = "item-card-left";

      let icon = document.createElement("div");
      icon.className = "item-icon-box";
      icon.textContent = w.name.charAt(0).toUpperCase();

      let info = document.createElement("div");
      let title = document.createElement("p");
      title.className = "item-card-title";
      title.textContent = w.name + " ";
      let rolePill = document.createElement("span");
      rolePill.className = "step-pill";
      rolePill.textContent = w.role;
      title.appendChild(rolePill);

      let sub = document.createElement("p");
      sub.className = "item-card-sub";
      sub.textContent = "Salary: UGX " + (w.monthlySalary || 0).toLocaleString() + "/mo • Paid: UGX " + (w.totalPaidThisMonth || 0).toLocaleString();

      let btnRow = document.createElement("div");
      btnRow.style.marginTop = "4px";
      let payBtn = document.createElement("button");
      payBtn.type = "button";
      payBtn.className = "mini-btn bg-green";
      payBtn.textContent = "Pay Salary";
      payBtn.onclick = (function(idx) { return function() { payWorkerSalary(idx); }; })(i);

      let remBtn = document.createElement("button");
      remBtn.type = "button";
      remBtn.className = "mini-btn bg-red";
      remBtn.style.marginLeft = "4px";
      remBtn.textContent = "Remove";
      remBtn.onclick = (function(idx) { return function() { removeWorker(idx); }; })(i);

      btnRow.appendChild(payBtn);
      btnRow.appendChild(remBtn);

      info.appendChild(title);
      info.appendChild(sub);
      info.appendChild(btnRow);
      left.appendChild(icon);
      left.appendChild(info);
      card.appendChild(left);
      listEl.appendChild(card);
    }
  }

  if (countEl) countEl.textContent = String(workersList.length);
  if (totalEl) totalEl.textContent = totalMonthly.toLocaleString();
}
function formatUgandaWhatsAppNumber(rawPhone) {
  let digits = (rawPhone || "").replace(/[^0-9]/g, "");
  if (digits.length === 10 && digits.charAt(0) === "0") digits = "256" + digits.substring(1);
  else if (digits.length === 9) digits = "256" + digits;
  return digits;
}

function addDebt() {
  let dName = document.getElementById("debtorName").value.trim();
  let dPhone = document.getElementById("debtorPhone").value.trim();
  let dItem = document.getElementById("debtItem").value.trim();
  let dAmt = parseInt(document.getElementById("debtAmount").value);

  if (dName !== "" && !isNaN(dAmt) && dAmt > 0) {
    debts.unshift({ customer: dName, phone: dPhone, items: dItem, amount: dAmt, date: getCurrentDateTime() });
    localStorage.setItem("shopDebts", JSON.stringify(debts));
    markDataChanged();
    document.getElementById("debtorName").value = "";
    document.getElementById("debtorPhone").value = "";
    document.getElementById("debtItem").value = "";
    document.getElementById("debtAmount").value = "";
    closeAllSheets();
    updateHomeScreen();
    updateDebtScreen();
  }
}

function sendDebtReminderWhatsApp(index) {
  let d = debts[index];
  let waPhone = formatUgandaWhatsAppNumber(d.phone);
  let msgText = currentLang === "LUG"
    ? ("Mkulamuse " + d.customer + ", kino kijjukizo okuva mu " + businessName + " ku bbanja lyo erya UGX " + d.amount.toLocaleString() + " (" + (d.items || "ebintu") + "). Webale nnyo!")
    : ("Hello " + d.customer + ", a friendly reminder from " + businessName + " regarding your balance of UGX " + d.amount.toLocaleString() + " (" + (d.items || "credit") + "). Thank you!");
  let encoded = encodeURIComponent(msgText);
  window.open(waPhone !== "" ? ("https://wa.me/" + waPhone + "?text=" + encoded) : ("https://wa.me?text=" + encoded), "_blank");
}

function payDebt(index) {
  let d = debts[index];
  let paidAmt = parseInt(prompt("Enter amount paid by " + d.customer + " (Owed: UGX " + d.amount.toLocaleString() + "):"));
  if (!isNaN(paidAmt) && paidAmt > 0) {
    sales.unshift({
      name: "Credit Paid: " + d.customer, category: "Credit Recovery", unit: "", qty: 1,
      stockIdx: -1, amount: paidAmt, cost: 0, method: "CASH", recordedAt: getCurrentDateTime()
    });
    localStorage.setItem("shopSales", JSON.stringify(sales));
    if (paidAmt >= d.amount) debts.splice(index, 1);
    else debts[index].amount = d.amount - paidAmt;
    localStorage.setItem("shopDebts", JSON.stringify(debts));
    markDataChanged();
    updateHomeScreen();
    updateDebtScreen();
    updateSalesScreen();
  }
}

function updateDebtScreen() {
  calculateTotals();
  let listBox = document.getElementById("debtCardsList");
  listBox.textContent = "";

  if (debts.length === 0) {
    let emptyCard = document.createElement("div");
    emptyCard.className = "stat-card";
    emptyCard.style.cssText = "text-align:center; color:#64748b;";
    emptyCard.textContent = "No unpaid customer credit (Mabanja) recorded.";
    listBox.appendChild(emptyCard);
  } else {
    for (let i = 0; i < debts.length; i++) {
      let d = debts[i];
      let card = document.createElement("div");
      card.className = "item-card";

      let left = document.createElement("div");
      left.className = "item-card-left";
      let icon = document.createElement("div");
      icon.className = "item-icon-box";
      icon.textContent = d.customer.charAt(0).toUpperCase();

      let info = document.createElement("div");
      let title = document.createElement("p");
      title.className = "item-card-title";
      title.textContent = d.customer;
      let sub = document.createElement("p");
      sub.className = "item-card-sub";
      sub.textContent = (d.items || "Credit") + " • " + d.date;

      let btnRow = document.createElement("div");
      btnRow.style.marginTop = "4px";
      let remBtn = document.createElement("button");
      remBtn.className = "mini-btn bg-green";
      remBtn.textContent = "Remind";
      remBtn.onclick = (function(idx) { return function() { sendDebtReminderWhatsApp(idx); }; })(i);

      let payBtn = document.createElement("button");
      payBtn.className = "mini-btn";
      payBtn.style.marginLeft = "4px";
      payBtn.textContent = "Pay";
      payBtn.onclick = (function(idx) { return function() { payDebt(idx); }; })(i);

      btnRow.appendChild(remBtn);
      btnRow.appendChild(payBtn);
      info.appendChild(title);
      info.appendChild(sub);
      info.appendChild(btnRow);
      left.appendChild(icon);
      left.appendChild(info);

      let right = document.createElement("div");
      right.className = "item-card-right";
      let amtP = document.createElement("p");
      amtP.className = "item-card-price";
      amtP.style.color = "#b91c1c";
      amtP.textContent = "UGX " + d.amount.toLocaleString();
      let stP = document.createElement("p");
      stP.className = "item-card-sub";
      stP.textContent = "Unpaid";
      right.appendChild(amtP);
      right.appendChild(stP);

      card.appendChild(left);
      card.appendChild(right);
      listBox.appendChild(card);
    }
  }

  document.getElementById("totalDebt").textContent = "UGX " + totalMabanjaOwed.toLocaleString();
  document.getElementById("debtCountLabel").textContent = debts.length + " Customers Owing";
}

function startNewBatch() {
  let prodName = document.getElementById("batchProductName").value.trim();
  let targetQty = parseInt(document.getElementById("batchTargetQty").value) || 1;
  let stepsRaw = document.getElementById("batchCustomSteps").value.trim();
  if (prodName !== "") {
    let parts = stepsRaw.split(",");
    let stageObjs = new Array();
    for (let i = 0; i < parts.length; i++) {
      if (parts[i].trim() !== "") stageObjs.push({ title: parts[i].trim(), cost: 0, done: false });
    }
    batches.unshift({ product: prodName, targetQty: targetQty, stages: stageObjs, startedAt: getCurrentDateTime() });
    localStorage.setItem("shopBatches", JSON.stringify(batches));
    markDataChanged();
    closeAllSheets();
    updateBatchScreen();
  }
}

function updateStageCost(bIdx, sIdx) {
  let amt = parseInt(prompt("Enter cost spent on '" + batches[bIdx].stages[sIdx].title + "' (UGX):"));
  if (!isNaN(amt) && amt >= 0) {
    batches[bIdx].stages[sIdx].cost = amt;
    localStorage.setItem("shopBatches", JSON.stringify(batches));
    markDataChanged();
    updateBatchScreen();
  }
}

function finishBatchToStock(bIdx) {
  let b = batches[bIdx];
  let totalSpent = 0;
  for (let i = 0; i < b.stages.length; i++) totalSpent += (b.stages[i].cost || 0);
  let unitCost = Math.round(totalSpent / b.targetQty);
  let sellPrice = parseInt(prompt("Total spend: UGX " + totalSpent.toLocaleString() + " (UGX " + unitCost.toLocaleString() + "/unit). Enter Selling Price per 1 unit:"));
  if (!isNaN(sellPrice) && sellPrice > 0) {
    finishSavingStockItem("Manufactured Batch", b.product, b.targetQty, unitCost, sellPrice, "Piece", "");
    batches.splice(bIdx, 1);
    localStorage.setItem("shopBatches", JSON.stringify(batches));
    markDataChanged();
    updateBatchScreen();
  }
}

function updateBatchScreen() {
  let container = document.getElementById("batchContainer");
  if (!container) return;
  container.textContent = "";

  if (batches.length === 0) {
    let emptyCard = document.createElement("div");
    emptyCard.className = "stat-card";
    emptyCard.style.cssText = "font-size:12px; color:#64748b;";
    emptyCard.textContent = "No active production batches. Tap + New Batch to track raw materials & stages.";
    container.appendChild(emptyCard);
    return;
  }

  for (let b = 0; b < batches.length; b++) {
    let batch = batches[b];
    let totalCost = 0;
    let sec = document.createElement("div");
    sec.className = "form-section";
    let hdr = document.createElement("strong");
    hdr.textContent = batch.product + " (" + batch.targetQty + " units)";
    sec.appendChild(hdr);

    for (let s = 0; s < batch.stages.length; s++) {
      let st = batch.stages[s];
      totalCost += (st.cost || 0);
      let row = document.createElement("div");
      row.style.cssText = "padding:5px 0; border-bottom:1px solid #f1f5f9; font-size:12px;";
      row.textContent = (s + 1) + ". " + st.title + ": UGX " + st.cost.toLocaleString() + " ";
      let cBtn = document.createElement("button");
      cBtn.className = "mini-btn";
      cBtn.textContent = "Set Cost";
      cBtn.onclick = (function(bi, si) { return function() { updateStageCost(bi, si); }; })(b, s);
      row.appendChild(cBtn);
      sec.appendChild(row);
    }

    let totP = document.createElement("p");
    totP.style.cssText = "margin:8px 0; font-size:12px; font-weight:bold;";
    totP.textContent = "Total Spend: UGX " + totalCost.toLocaleString();
    sec.appendChild(totP);

    let finBtn = document.createElement("button");
    finBtn.className = "btn btn-green";
    finBtn.textContent = "Complete & Move to Stock";
    finBtn.onclick = (function(bi) { return function() { finishBatchToStock(bi); }; })(b);
    sec.appendChild(finBtn);
    container.appendChild(sec);
  }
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
    updateHomeScreen();
    updateReportsScreen();
  }
}

function checkDrawerBalance() {
  calculateTotals();
  let countedVal = parseInt(document.getElementById("countedCashInput").value);
  let resBox = document.getElementById("drawerBalanceResult");
  let repCountSpan = document.getElementById("repCountedCash");

  if (isNaN(countedVal)) {
    resBox.style.color = "#1e3a8a";
    resBox.textContent = "Expected Cash: UGX " + drawerCashExpected.toLocaleString();
    if (repCountSpan) repCountSpan.textContent = "Not counted";
  } else {
    let diff = countedVal - drawerCashExpected;
    if (diff === 0) {
      resBox.style.color = "#15803d";
      resBox.textContent = "✓ Balanced! Cash matches expected UGX " + drawerCashExpected.toLocaleString();
      if (repCountSpan) repCountSpan.textContent = "UGX " + countedVal.toLocaleString() + " (Balanced ✓)";
    } else if (diff < 0) {
      resBox.style.color = "#b91c1c";
      resBox.textContent = "⚠️ Short by UGX " + Math.abs(diff).toLocaleString() + " (Expected: UGX " + drawerCashExpected.toLocaleString() + ")";
      if (repCountSpan) repCountSpan.textContent = "UGX " + countedVal.toLocaleString() + " (Short by UGX " + Math.abs(diff).toLocaleString() + ")";
    } else {
      resBox.style.color = "#1d4ed8";
      resBox.textContent = "ℹ️ Over by UGX " + diff.toLocaleString() + " (Expected: UGX " + drawerCashExpected.toLocaleString() + ")";
      if (repCountSpan) repCountSpan.textContent = "UGX " + countedVal.toLocaleString() + " (Over by UGX " + diff.toLocaleString() + ")";
    }
  }
}
function makeLedgerRow(leftText, rightText, isBold, colorHex) {
  let row = document.createElement("div");
  row.style.display = "flex";
  row.style.justifyContent = "space-between";
  if (isBold) row.style.fontWeight = "bold";
  if (colorHex) row.style.color = colorHex;
  let lSpan = document.createElement("span");
  lSpan.textContent = leftText;
  let rSpan = document.createElement("span");
  rSpan.textContent = rightText;
  row.appendChild(lSpan);
  row.appendChild(rSpan);
  return row;
}

function makeLedgerSectionHeader(titleText) {
  let hdr = document.createElement("div");
  hdr.style.borderTop = "1px dashed #000";
  hdr.style.borderBottom = "1px dashed #000";
  hdr.style.padding = "4px 0";
  hdr.style.margin = "6px 0";
  hdr.style.fontWeight = "bold";
  hdr.textContent = titleText;
  return hdr;
}

function makeLedgerLine(textStr) {
  let line = document.createElement("div");
  line.textContent = textStr;
  return line;
}

function makeLedgerTotal(labelStr, amountNum) {
  let box = document.createElement("div");
  box.style.textAlign = "right";
  box.style.marginTop = "4px";
  box.style.fontWeight = "bold";
  box.textContent = "----------------- " + labelStr + ": " + amountNum.toLocaleString() + " UGX";
  return box;
}

function renderCattleLedgerDom(container, idx) {
  container.textContent = "";
  let c = cattleList[idx];
  let daysOnFarm = Math.max(1, getFlockAgeDays(c.acquiredDate));
  let weightGain = Math.round(((c.currentWeight || 0) - (c.initWeight || 0)) * 10) / 10;
  let avgMilkPerDay = ((c.totalMilkLiters || 0) / daysOnFarm).toFixed(1);
  let statusLabel = c.status === "ACTIVE" ? (c.purpose === "DAIRY" ? "ACTIVE (Lactating)" : "ACTIVE (Fattening)") : c.status;

  let topBox = document.createElement("div");
  topBox.style.borderTop = "2px solid #000";
  topBox.style.borderBottom = "2px solid #000";
  topBox.style.padding = "4px 0";
  topBox.style.marginBottom = "6px";
  topBox.appendChild(makeLedgerRow("Ear Tag ID: " + c.tagId, "Category: CATTLE (" + c.purpose + ")", true));
  topBox.appendChild(makeLedgerRow("Animal Name: " + c.name + " (" + c.breed + ")", "Status: " + statusLabel, false));
  topBox.appendChild(makeLedgerRow("Date Acquired: " + c.acquiredDate, "Days on Farm: " + daysOnFarm + " Days", false));
  container.appendChild(topBox);

  container.appendChild(makeLedgerSectionHeader("1. PRODUCTION & HEALTH SUMMARY"));
  container.appendChild(makeLedgerLine("* Current Weight: " + c.currentWeight + " kg (" + (weightGain >= 0 ? "Gained +" : "") + weightGain + " kg since purchase)"));
  if (c.purpose === "DAIRY") {
    container.appendChild(makeLedgerLine("* Total Milk Produced: " + (c.totalMilkLiters || 0).toLocaleString() + " Liters (Avg: " + avgMilkPerDay + " Liters / day)"));
  }
  let hLog = c.healthLog || new Array();
  container.appendChild(makeLedgerLine("* Health / Vet Visits: " + hLog.length + " Treatments"));

  container.appendChild(makeLedgerSectionHeader("2. EXPENSES BREAKDOWN (MONEY OUT)"));
  let totalCowExp = 0;
  let eLog = c.expenseLog || new Array();
  if (eLog.length === 0) {
    container.appendChild(makeLedgerLine("* No expenses logged."));
  } else {
    for (let i = 0; i < eLog.length; i++) {
      let eAmt = eLog[i].amount || 0;
      totalCowExp += eAmt;
      container.appendChild(makeLedgerRow("* " + eLog[i].category + ":", eAmt.toLocaleString() + " UGX", false));
    }
  }
  container.appendChild(makeLedgerTotal("TOTAL EXPENSES TO DATE", totalCowExp));

  let milkRev = 0;
  let calfRev = 0;
  let liveRev = 0;
  let milkLitersSold = 0;
  for (let s = 0; s < sales.length; s++) {
    if (sales[s].cattleTagId === c.tagId) {
      let amt = sales[s].amount || 0;
      let nm = (sales[s].name || "").toLowerCase();
      if (nm.indexOf("milk") !== -1) {
        milkRev += amt;
        milkLitersSold += (sales[s].qty || 0);
      } else if (nm.indexOf("calf") !== -1) {
        calfRev += amt;
      } else {
        liveRev += amt;
      }
    }
  }
  let totalCowRev = milkRev + calfRev + liveRev;
  container.appendChild(makeLedgerSectionHeader("3. REVENUE BREAKDOWN (MONEY IN)"));
  container.appendChild(makeLedgerRow("* Fresh Milk Sales (" + milkLitersSold.toLocaleString() + " L):", milkRev.toLocaleString() + " UGX", false));
  container.appendChild(makeLedgerRow("* Calf Sales:", calfRev.toLocaleString() + " UGX", false));
  container.appendChild(makeLedgerRow("* Live Animal Sale (" + (liveRev > 0 ? "Sold" : "Not yet sold") + "):", liveRev.toLocaleString() + " UGX", false));
  container.appendChild(makeLedgerTotal("TOTAL REVENUE TO DATE", totalCowRev));

  let netPL = totalCowRev - totalCowExp;
  let roiPct = totalCowExp > 0 ? ((netPL / totalCowExp) * 100).toFixed(1) : "0.0";
  let ongoingCareCost = Math.max(0, totalCowExp - (c.purchasePrice || 0));
  let dailyCareCost = Math.round(ongoingCareCost / daysOnFarm);
  let plColor = netPL >= 0 ? "#15803d" : "#b91c1c";
  let plTag = netPL >= 0 ? "[PROFIT]" : "[LOSS]";

  container.appendChild(makeLedgerSectionHeader("4. NET PROFIT / LOSS & KEY RATIOS"));
  container.appendChild(makeLedgerRow("* NET PROFIT / LOSS:", (netPL >= 0 ? "+" : "") + netPL.toLocaleString() + " UGX " + plTag, true, plColor));
  container.appendChild(makeLedgerRow("* Return on Investment (ROI):", (netPL >= 0 ? "+" : "") + roiPct + "%", false));
  container.appendChild(makeLedgerRow("* Daily Feed & Care Cost:", dailyCareCost.toLocaleString() + " UGX / day", false));
  if (c.purpose === "DAIRY") {
    let breakEvenLiters = (dailyCareCost / 1200).toFixed(1);
    container.appendChild(makeLedgerRow("* Break-Even Milk Needed:", breakEvenLiters + " Liters / day", true));
  } else {
    container.appendChild(makeLedgerRow("* Break-Even Sale Price:", totalCowExp.toLocaleString() + " UGX", true));
  }
}

function renderPoultryLedgerDom(container, idx) {
  container.textContent = "";
  let f = poultryFlocks[idx];
  let ageDays = Math.max(1, getFlockAgeDays(f.startDate));

  let topBox = document.createElement("div");
  topBox.style.borderTop = "2px solid #000";
  topBox.style.borderBottom = "2px solid #000";
  topBox.style.padding = "4px 0";
  topBox.style.marginBottom = "6px";
  topBox.appendChild(makeLedgerRow("Batch Name: " + f.name, "Type: " + (f.birdType || "POULTRY"), true));
  topBox.appendChild(makeLedgerRow("Batch ID: " + f.id, "Status: " + (f.status || "ACTIVE"), false));
  topBox.appendChild(makeLedgerRow("Date Started: " + f.startDate, "Flock Age: " + ageDays + " Days (Wk " + Math.floor(ageDays / 7) + ")", false));
  container.appendChild(topBox);

  let mortRate = f.startQty > 0 ? (((f.deadQty || 0) / f.startQty) * 100).toFixed(1) : "0.0";
  container.appendChild(makeLedgerSectionHeader("1. FLOCK SURVIVAL & MORTALITY SUMMARY"));
  container.appendChild(makeLedgerLine("* Chicks Placed: " + f.startQty + " birds"));
  container.appendChild(makeLedgerLine("* Mortality (Deaths): " + (f.deadQty || 0) + " birds (Mortality Rate: " + mortRate + "%)"));
  container.appendChild(makeLedgerLine("* Birds Sold: " + (f.birdsSold || 0) + " | Live Remaining: " + f.aliveQty + " birds"));
  container.appendChild(makeLedgerLine("* Vaccines Completed: " + (f.doneVaccines || new Array()).length + " of " + UGANDA_VACCINE_PLAN.length));

  container.appendChild(makeLedgerSectionHeader("2. FLOCK EXPENSES BREAKDOWN (MONEY OUT)"));
  let totalBatchExpenses = 0;
  let logList = f.expenseLog || new Array();
  if (logList.length === 0 && (f.chickCost || 0) > 0) {
    totalBatchExpenses = f.chickCost;
    container.appendChild(makeLedgerRow("* Day-Old Chicks (" + f.startQty + " birds):", f.chickCost.toLocaleString() + " UGX", false));
  } else {
    for (let j = 0; j < logList.length; j++) {
      let eAmt = logList[j].amount || 0;
      totalBatchExpenses += eAmt;
      container.appendChild(makeLedgerRow("* " + logList[j].category + ":", eAmt.toLocaleString() + " UGX", false));
    }
  }
  container.appendChild(makeLedgerTotal("TOTAL FLOCK EXPENSES", totalBatchExpenses));

  let totalBatchRevenue = 0;
  let eggRev = 0;
  let birdRev = 0;
  let otherRev = 0;
  for (let i = 0; i < sales.length; i++) {
    if (String(sales[i].poultryBatchId) === String(f.id)) {
      let amt = sales[i].amount || 0;
      let nm = (sales[i].name || "").toLowerCase();
      totalBatchRevenue += amt;
      if (nm.indexOf("egg") !== -1) eggRev += amt;
      else if (nm.indexOf("broiler") !== -1 || nm.indexOf("layer") !== -1 || nm.indexOf("bird") !== -1 || nm.indexOf("chicken") !== -1) birdRev += amt;
      else otherRev += amt;
    }
  }
  container.appendChild(makeLedgerSectionHeader("3. FLOCK REVENUE BREAKDOWN (MONEY IN)"));
  container.appendChild(makeLedgerRow("* Live / Dressed Bird Sales:", birdRev.toLocaleString() + " UGX", false));
  container.appendChild(makeLedgerRow("* Fresh Egg Tray Sales:", eggRev.toLocaleString() + " UGX", false));
  container.appendChild(makeLedgerRow("* Manure & Other Farm Income:", otherRev.toLocaleString() + " UGX", false));
  container.appendChild(makeLedgerTotal("TOTAL FLOCK REVENUE", totalBatchRevenue));

  let netPL = totalBatchRevenue - totalBatchExpenses;
  let survivingBirds = Math.max(1, (f.startQty - (f.deadQty || 0)));
  let costPerBird = Math.round(totalBatchExpenses / survivingBirds);
  let roiPct = totalBatchExpenses > 0 ? ((netPL / totalBatchExpenses) * 100).toFixed(1) : "0.0";
  let plColor = netPL >= 0 ? "#15803d" : "#b91c1c";
  let plTag = netPL >= 0 ? "[PROFIT]" : "[LOSS]";

  container.appendChild(makeLedgerSectionHeader("4. NET PROFIT / LOSS & PER-BIRD COST"));
  container.appendChild(makeLedgerRow("* NET PROFIT / LOSS:", (netPL >= 0 ? "+" : "") + netPL.toLocaleString() + " UGX " + plTag, true, plColor));
  container.appendChild(makeLedgerRow("* Return on Investment (ROI):", (netPL >= 0 ? "+" : "") + roiPct + "%", false));
  container.appendChild(makeLedgerRow("* Break-Even Cost Per Bird:", costPerBird.toLocaleString() + " UGX / bird", true));
}
function updateReportsScreen() {
  calculateTotals();
  checkDrawerBalance();
  renderWorkersSection();

  let expListEl = document.getElementById("expenseCardsList");
  let repExpBody = document.getElementById("repExpenseLogBody");
  expListEl.textContent = "";
  repExpBody.textContent = "";

  if (expenses.length === 0) {
    let emptyRow = document.createElement("tr");
    let emptyCell = document.createElement("td");
    emptyCell.colSpan = 3;
    emptyCell.style.border = "1px solid #000";
    emptyCell.style.padding = "4px";
    emptyCell.textContent = "No expenses logged today.";
    emptyRow.appendChild(emptyCell);
    repExpBody.appendChild(emptyRow);
  } else {
    for (let i = 0; i < expenses.length; i++) {
      let rowDiv = document.createElement("div");
      rowDiv.style.display = "flex";
      rowDiv.style.justifyContent = "space-between";
      rowDiv.style.padding = "6px 0";
      rowDiv.style.borderBottom = "1px solid #f1f5f9";
      rowDiv.style.fontSize = "12px";
      let leftSp = document.createElement("span");
      leftSp.textContent = expenses[i].reason + " (" + expenses[i].time + ")";
      let rightSt = document.createElement("strong");
      rightSt.textContent = "-UGX " + expenses[i].amount.toLocaleString();
      rowDiv.appendChild(leftSp);
      rowDiv.appendChild(rightSt);
      expListEl.appendChild(rowDiv);

      let tr = document.createElement("tr");
      let td1 = document.createElement("td");
      td1.style.border = "1px solid #000";
      td1.style.padding = "4px";
      td1.textContent = expenses[i].time;
      let td2 = document.createElement("td");
      td2.style.border = "1px solid #000";
      td2.style.padding = "4px";
      td2.textContent = expenses[i].reason;
      let td3 = document.createElement("td");
      td3.style.border = "1px solid #000";
      td3.style.padding = "4px";
      td3.style.textAlign = "right";
      td3.textContent = expenses[i].amount.toLocaleString();
      tr.appendChild(td1);
      tr.appendChild(td2);
      tr.appendChild(td3);
      repExpBody.appendChild(tr);
    }
  }
  document.getElementById("expenseTotal").innerText = expensesGrandTotal.toLocaleString();

  let headerEl = document.getElementById("repShopHeader");
  let badgeEl = document.getElementById("repBusinessTypeBadge");
  let selBar = document.getElementById("livestockReportSelectorBar");
  let selEl = document.getElementById("reportSubjectSelect");
  let customLedger = document.getElementById("customLivestockLedgerContainer");
  let retailWrap = document.getElementById("retailLedgerWrapper");

  if (selBar) selBar.classList.add("hidden");
  if (customLedger) customLedger.classList.add("hidden");
  if (retailWrap) retailWrap.classList.remove("hidden");

  if (businessType === "CATTLE") {
    headerEl.innerText = "DUKABOOK LIVESTOCK PROFIT & LOSS REPORT";
    badgeEl.innerText = businessName + " — INDIVIDUAL EAR-TAG LEDGER";
    if (retailWrap) retailWrap.classList.add("hidden");
    if (selBar) selBar.classList.remove("hidden");
    if (customLedger) customLedger.classList.remove("hidden");
    document.getElementById("lblLivestockSelector").innerText = "Select Cow Ear Tag (tag_id):";

    let prevVal = selEl.value;
    selEl.textContent = "";
    if (cattleList.length === 0) {
      let opt = document.createElement("option");
      opt.value = "-1";
      opt.textContent = "No cattle added yet (Go to Herd tab)";
      selEl.appendChild(opt);
      customLedger.textContent = "No ear-tagged cattle recorded yet. Go to Herd and add a cow or load sample data.";
    } else {
      for (let c = 0; c < cattleList.length; c++) {
        let opt = document.createElement("option");
        opt.value = String(c);
        opt.textContent = cattleList[c].tagId + " — " + cattleList[c].name + " (" + cattleList[c].breed + " • " + cattleList[c].purpose + ")";
        selEl.appendChild(opt);
      }
      if (prevVal !== "" && cattleList[parseInt(prevVal)]) selEl.value = prevVal;
      renderCattleLedgerDom(customLedger, parseInt(selEl.value) || 0);
    }
    return;
  }

  if (businessType === "POULTRY") {
    headerEl.innerText = "DUKABOOK POULTRY FLOCK PROFIT & LOSS REPORT";
    badgeEl.innerText = businessName + " — BATCH LIFECYCLE LEDGER";
    if (retailWrap) retailWrap.classList.add("hidden");
    if (selBar) selBar.classList.remove("hidden");
    if (customLedger) customLedger.classList.remove("hidden");
    document.getElementById("lblLivestockSelector").innerText = "Select Poultry Flock Batch (batch_id):";

    let prevVal = selEl.value;
    selEl.textContent = "";
    if (poultryFlocks.length === 0) {
      let opt = document.createElement("option");
      opt.value = "-1";
      opt.textContent = "No chicken batches added yet (Go to Flock tab)";
      selEl.appendChild(opt);
      customLedger.textContent = "No poultry batches recorded yet. Go to Flock and add a batch or load sample data.";
    } else {
      for (let f = 0; f < poultryFlocks.length; f++) {
        let opt = document.createElement("option");
        opt.value = String(f);
        opt.textContent = poultryFlocks[f].name + " (" + poultryFlocks[f].aliveQty + " live • " + (poultryFlocks[f].status || "ACTIVE") + ")";
        selEl.appendChild(opt);
      }
      if (prevVal !== "" && poultryFlocks[parseInt(prevVal)]) selEl.value = prevVal;
      renderPoultryLedgerDom(customLedger, parseInt(selEl.value) || 0);
    }
    return;
  }

  headerEl.innerText = (businessName !== "" ? businessName : "DUKABOOK") + " — CLOSING REPORT";
  document.getElementById("repOpeningTime").innerText = dayOpeningStamp;
  document.getElementById("reportDateLabel").innerText = getCurrentDateTime();
  document.getElementById("repExpenses").innerText = expensesGrandTotal.toLocaleString();

  let badgeText = "RETAIL SHOP LEDGER";
  if (businessType === "HARDWARE") badgeText = "HARDWARE & AGRO-INPUT LEDGER";
  if (businessType === "MOMO_AGENT") badgeText = "MOBILE MONEY & AGENT BANKING STATEMENT";
  if (businessType === "WORKSHOP") badgeText = "WORKSHOP & PRODUCTION LEDGER";
  if (businessType === "SERVICE") badgeText = "SALON, MENU & SERVICES LEDGER";
  badgeEl.innerText = badgeText;

  let stdSummary = document.getElementById("repStandardSummary");
  let agentSummary = document.getElementById("repAgentSummary");
  let repShelfRow = document.getElementById("repShelfRow");

  let totalPayroll = 0;
  for (let w = 0; w < workersList.length; w++) totalPayroll += (workersList[w].monthlySalary || 0);
  let wSumEl = document.getElementById("repWorkersSummary");
  if (wSumEl) wSumEl.innerText = workersList.length + " Staff (UGX " + totalPayroll.toLocaleString() + "/mo)";

  if (businessType === "MOMO_AGENT") {
    stdSummary.classList.add("hidden");
    agentSummary.classList.remove("hidden");
    let netComm = agentGrossCommission - expensesGrandTotal;
    let totalCap = drawerCashExpected + (agentBalances.mtn || 0) + (agentBalances.airtel || 0) + (agentBalances.bank || 0);
    document.getElementById("repAgentNetComm").innerText = netComm.toLocaleString();
    document.getElementById("repAgentGrossComm").innerText = agentGrossCommission.toLocaleString();
    document.getElementById("repAgentDeposits").innerText = agentDepositsTotal.toLocaleString();
    document.getElementById("repAgentWithdraws").innerText = agentWithdrawsTotal.toLocaleString();
    document.getElementById("repAgentClosingCash").innerText = drawerCashExpected.toLocaleString();
    document.getElementById("repAgentClosingMtn").innerText = (agentBalances.mtn || 0).toLocaleString();
    document.getElementById("repAgentClosingAirtel").innerText = (agentBalances.airtel || 0).toLocaleString();
    document.getElementById("repAgentClosingBank").innerText = (agentBalances.bank || 0).toLocaleString();
    document.getElementById("repAgentTotalCapital").innerText = totalCap.toLocaleString();
  } else {
    stdSummary.classList.remove("hidden");
    agentSummary.classList.add("hidden");
    repShelfRow.classList.toggle("hidden", businessType === "SERVICE");
        document.getElementById("repNetSalesFirst").innerText = (allSalesTotal - expensesGrandTotal).toLocaleString();
    document.getElementById("repTotalSales").innerText = allSalesTotal.toLocaleString();
    document.getElementById("repCashSales").innerText = cashSalesTotal.toLocaleString();
    document.getElementById("repMtnSales").innerText = mtnSalesTotal.toLocaleString();
    document.getElementById("repAirtelSales").innerText = airtelSalesTotal.toLocaleString();
    document.getElementById("repCardSales").innerText = cardSalesTotal.toLocaleString();
    document.getElementById("repDrawerCash").innerText = drawerCashExpected.toLocaleString();
    document.getElementById("repShelfSales").innerText = totalExpectedStockSales.toLocaleString();
    document.getElementById("repMabanja").innerText = totalMabanjaOwed.toLocaleString();
    document.getElementById("repNetProfit").innerText = showProfit ? (trueNetProfit.toLocaleString() + " UGX") : "*** Locked ***";
  }

  let groupTotals = {};
  let itemTotals = {};
  for (let j = 0; j < sales.length; j++) {
    let s = sales[j];
    let gKey = businessType === "SERVICE" ? (s.staffName || "General Staff") : (s.category || "General");
    let pTitle = s.name || "Entry";
    groupTotals[gKey] = (groupTotals[gKey] || 0) + s.amount;
    if (!itemTotals[pTitle]) itemTotals[pTitle] = { qty: 0, amount: 0, unit: s.unit || "" };
    itemTotals[pTitle].qty = Math.round((itemTotals[pTitle].qty + (s.qty || 1)) * 100) / 100;
    itemTotals[pTitle].amount += s.amount;
  }

  let catEl = document.getElementById("repCategoryBreakdown");
  catEl.textContent = "";
  let catKeys = Object.keys(groupTotals);
  if (catKeys.length === 0) {
    catEl.textContent = "No records yet.";
  } else {
    for (let k = 0; k < catKeys.length; k++) {
      catEl.appendChild(makeLedgerLine("• " + catKeys[k] + ": UGX " + groupTotals[catKeys[k]].toLocaleString()));
    }
  }

  let bestEl = document.getElementById("repBestSellers");
  bestEl.textContent = "";
  let itemKeys = Object.keys(itemTotals);
  if (itemKeys.length === 0) {
    bestEl.textContent = "No records yet.";
  } else {
    for (let m = 0; m < Math.min(5, itemKeys.length); m++) {
      let it = itemTotals[itemKeys[m]];
      bestEl.appendChild(makeLedgerLine("• " + itemKeys[m] + " (" + it.qty + " " + it.unit + " — UGX " + it.amount.toLocaleString() + ")"));
    }
  }
}

function printClosingReport() { window.print(); }
function closeMonthlyReport() { document.getElementById("monthlyReportCard").classList.add("hidden"); }
function printMonthlyReport() { window.print(); }

function openMonthlyReport() {
  calculateTotals();
  let todayRev = businessType === "MOMO_AGENT" ? agentGrossCommission : allSalesTotal;
  let monthRevenue = todayRev;
  let monthExpenses = expensesGrandTotal;
  let mBody = document.getElementById("monthlyReportBody");
  mBody.textContent = "";

  for (let i = 0; i < monthlyArchive.length; i++) {
    monthRevenue += (monthlyArchive[i].totalSales || 0);
    monthExpenses += (monthlyArchive[i].totalExpenses || 0);
  }
  mBody.appendChild(makeLedgerLine("Monthly Net Income: UGX " + (monthRevenue - monthExpenses).toLocaleString()));
  mBody.appendChild(makeLedgerLine("Total Revenue: UGX " + monthRevenue.toLocaleString()));
  mBody.appendChild(makeLedgerLine("Total Expenses: -UGX " + monthExpenses.toLocaleString()));
  if (monthlyArchive.length === 0) {
    mBody.appendChild(makeLedgerLine("Today is the first active day this month."));
  } else {
    for (let j = 0; j < monthlyArchive.length; j++) {
      mBody.appendChild(makeLedgerLine("• " + monthlyArchive[j].dateLabel + ": UGX " + (monthlyArchive[j].totalSales || 0).toLocaleString()));
    }
  }
  document.getElementById("monthlyReportCard").classList.remove("hidden");
}

function closeDay() {
  if (prompt("Enter Owner PIN to archive today and start a new day:") === ownerPin) {
    calculateTotals();
    let dayRev = businessType === "MOMO_AGENT" ? agentGrossCommission : allSalesTotal;
    monthlyArchive.unshift({ dateLabel: dayOpeningStamp + " to " + getCurrentDateTime(), totalSales: dayRev, totalExpenses: expensesGrandTotal, netSales: dayRev - expensesGrandTotal });
    localStorage.setItem("shopMonthlyArchive", JSON.stringify(monthlyArchive));
    if (businessType === "MOMO_AGENT") {
      agentBalances.cash = drawerCashExpected;
      localStorage.setItem("shopAgentBalances", JSON.stringify(agentBalances));
    }
    sales = new Array();
    expenses = new Array();
    poultryEggsCollected = 0;
    poultryFeedBagsUsed = 0;
    dayOpeningStamp = getCurrentDateTime();
    activeDateKey = new Date().toDateString();
    localStorage.setItem("shopSales", "[]");
    localStorage.setItem("shopExpenses", "[]");
    localStorage.setItem("shopPoultryEggsCollected", "0");
    localStorage.setItem("shopPoultryFeedBagsUsed", "0");
    localStorage.setItem("dukabookOpeningStamp", dayOpeningStamp);
    localStorage.setItem("dukabookActiveDateKey", activeDateKey);
    markDataChanged();
    updateHomeScreen();
    updateSalesScreen();
    updateReportsScreen();
    alert("Day archived! Ready for a new day.");
  } else {
    alert("Wrong Owner PIN.");
  }
}
function sendWhatsAppReport() {
  calculateTotals();
  let waPhone = formatUgandaWhatsAppNumber(ownerPhone);
  if (businessType === "CATTLE" && cattleList.length > 0) {
    let idx = parseInt(document.getElementById("reportSubjectSelect").value) || 0;
    let c = cattleList[idx] || cattleList[0];
    let msg = encodeURIComponent("*" + businessName + " — DUKABOOK LIVESTOCK P&L (" + c.tagId + ")*\nAnimal: " + c.name + " (" + c.breed + ")\nWorkers on Farm: " + workersList.length + "\nOpen DukaBook > More to print the full Ear-Tag P&L statement.");
    window.open(waPhone !== "" ? ("https://wa.me/" + waPhone + "?text=" + msg) : ("https://wa.me/?text=" + msg), "_blank");
    return;
  }
  if (businessType === "POULTRY" && poultryFlocks.length > 0) {
    let idx = parseInt(document.getElementById("reportSubjectSelect").value) || 0;
    let f = poultryFlocks[idx] || poultryFlocks[0];
    let msg = encodeURIComponent("*" + businessName + " — POULTRY FLOCK P&L*\nBatch: " + f.name + " | Live: " + f.aliveQty + " birds\nWorkers: " + workersList.length + "\nOpen DukaBook > More to print the full Flock P&L statement.");
    window.open(waPhone !== "" ? ("https://wa.me" + waPhone + "?text=" + msg) : ("https://wa.me" + msg), "_blank");
    return;
  }
  let lines = [
    "*" + businessName + " — CLOSING REPORT*",
    "Opened: " + dayOpeningStamp,
    "Closed: " + getCurrentDateTime(),
    "------------------------",
    "*Net Sales: UGX " + (allSalesTotal - expensesGrandTotal).toLocaleString() + "*",
    "Gross Sales: UGX " + allSalesTotal.toLocaleString(),
    "Expenses & Salaries: -UGX " + expensesGrandTotal.toLocaleString(),
    "Expected Cash in Drawer: UGX " + drawerCashExpected.toLocaleString(),
    "Unpaid Mabanja: UGX " + totalMabanjaOwed.toLocaleString(),
    "_Powered by Opportunity Systems_"
  ];
  let encoded = encodeURIComponent(lines.join("\n"));
  window.open(waPhone !== "" ? ("https://wa.me" + waPhone + "?text=" + encoded) : ("https://wa.me" + encoded), "_blank");
}

function saveOwnerSettings() {
  businessType = document.getElementById("settingsBusinessType").value;
  let nName = document.getElementById("ownerNameInput").value.trim();
  let nShop = document.getElementById("shopNameInput").value.trim();
  let nPhone = document.getElementById("ownerPhoneInput").value.trim();
  let nPin = document.getElementById("newPinInput").value.trim();
  if (nName !== "") ownerName = nName;
  if (nShop !== "") businessName = nShop;
  if (nPhone !== "") ownerPhone = nPhone;
  if (nPin.length === 4) ownerPin = nPin;
  activeBusinessId = "BIZ-" + normalizeItemKey(businessName) + "-" + businessType;
  localStorage.setItem("shopBusinessId", activeBusinessId);
  localStorage.setItem("shopBusinessType", businessType);
  localStorage.setItem("shopOwnerName", ownerName);
  localStorage.setItem("shopBusinessName", businessName);
  localStorage.setItem("shopOwnerPhone", ownerPhone);
  localStorage.setItem("shopOwnerPin", ownerPin);
  applyBusinessBranding();
  applyBusinessTypeUI();
  updateHomeScreen();
  markDataChanged();
  alert("Owner settings saved!");
}

function contactSupportWhatsApp() {
  let msg = encodeURIComponent("Hello Opportunity Systems Support! I need help with DukaBook: " + (businessName || "New Business"));
  window.open("https://wa.me/256702671719?text=" + msg, "_blank");
}

function logoutShopAccount() {
  if (prompt("Enter 4-Digit Owner PIN to Log Out:") === ownerPin) {
    localStorage.clear();
    location.reload();
  }
}

function downloadBackup() {
  let dataStr = JSON.stringify({
    ownerName: ownerName, businessName: businessName, businessType: businessType, ownerPhone: ownerPhone,
    ownerAvatarPhoto: ownerAvatarPhoto, sales: sales, debts: debts, stocks: stocks, expenses: expenses,
    batches: batches, agentBalances: agentBalances, poultryFlocks: poultryFlocks, cattleList: cattleList,
    workersList: workersList, monthlyArchive: monthlyArchive
  });
  let link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([dataStr], { type: "application/json" }));
  link.download = "DukaBook_Backup.json";
  link.click();
}

function restoreBackup(event) {
  let file = event.target.files[0];
  if (file) {
    let reader = new FileReader();
    reader.onload = function(e) {
      let data = JSON.parse(e.target.result);
      localStorage.setItem("shopSales", JSON.stringify(data.sales || new Array()));
      localStorage.setItem("shopDebts", JSON.stringify(data.debts || new Array()));
      localStorage.setItem("shopStocks", JSON.stringify(data.stocks || new Array()));
      localStorage.setItem("shopExpenses", JSON.stringify(data.expenses || new Array()));
      localStorage.setItem("shopBatches", JSON.stringify(data.batches || new Array()));
      localStorage.setItem("shopAgentBalances", JSON.stringify(data.agentBalances || { cash: 0, mtn: 0, airtel: 0, bank: 0 }));
      localStorage.setItem("shopPoultryFlocks", JSON.stringify(data.poultryFlocks || new Array()));
      localStorage.setItem("shopCattleList", JSON.stringify(data.cattleList || new Array()));
      localStorage.setItem("shopWorkersList", JSON.stringify(data.workersList || new Array()));
      localStorage.setItem("shopMonthlyArchive", JSON.stringify(data.monthlyArchive || new Array()));
      if (data.ownerAvatarPhoto) localStorage.setItem("shopOwnerAvatar", data.ownerAvatarPhoto);
      location.reload();
    };
    reader.readAsText(file);
  }
}
function updateSyncBadge(isSynced) {
  let badge = document.getElementById("syncStatusBadge");
  if (badge) {
    badge.className = isSynced ? "sync-pill sync-online" : "sync-pill";
    badge.innerText = isSynced ? "Cloud Synced" : (navigator.onLine ? "Syncing..." : "Offline (Saved on Phone)");
  }
}

function markDataChanged() {
  hasPendingSync = true;
  localStorage.setItem("dukabookPendingSync", "true");
  updateSyncBadge(false);
  if (navigator.onLine) triggerCloudBackup(false);
}

function triggerCloudBackup(isManual) {
  if (ownerPhone !== "" && businessName !== "") {
    let fullSnapshot = JSON.stringify({
      businessId: activeBusinessId, ownerName: ownerName, businessName: businessName, businessType: businessType,
      ownerPhone: ownerPhone, ownerAvatarPhoto: ownerAvatarPhoto, sales: sales, debts: debts, stocks: stocks,
      expenses: expenses, batches: batches, agentBalances: agentBalances, poultryFlocks: poultryFlocks,
      poultryEggsCollected: poultryEggsCollected, poultryFeedBagsUsed: poultryFeedBagsUsed, cattleList: cattleList,
      workersList: workersList, monthlyArchive: monthlyArchive
    });
    fetch(API_BASE + "/register-shop", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ownerName: ownerName, businessName: businessName, ownerPhone: ownerPhone,
        appVersion: APP_VERSION, lastActive: getCurrentDateTime(), fullBackupJson: fullSnapshot
      })
    })
    .then(function(res) {
      if (res.ok) {
        hasPendingSync = false;
        localStorage.setItem("dukabookPendingSync", "false");
        updateSyncBadge(true);
        fetchUserBusinessesSilently();
        if (isManual) alert("Cloud backup uploaded successfully!");
      }
    })
    .catch(function() {
      updateSyncBadge(false);
      if (isManual) alert("No internet connection. Saved on phone and will sync later.");
    });
  }
}

let foundCloudShopsCache = new Array();

function applyRestoredShopObject(shopData) {
  if (shopData && shopData.fullBackupJson) {
    let parsed = JSON.parse(shopData.fullBackupJson);
    let rType = parsed.businessType || "RETAIL";
    let rName = parsed.businessName || shopData.businessName || "";
    localStorage.setItem("shopBusinessId", parsed.businessId || ("BIZ-" + normalizeItemKey(rName) + "-" + rType));
    localStorage.setItem("shopOwnerName", parsed.ownerName || shopData.ownerName || "");
    localStorage.setItem("shopBusinessName", rName);
    localStorage.setItem("shopBusinessType", rType);
    localStorage.setItem("shopOwnerPhone", parsed.ownerPhone || shopData.ownerPhone || "");
    if (parsed.ownerAvatarPhoto) localStorage.setItem("shopOwnerAvatar", parsed.ownerAvatarPhoto);
    localStorage.setItem("shopSales", JSON.stringify(parsed.sales || new Array()));
    localStorage.setItem("shopDebts", JSON.stringify(parsed.debts || new Array()));
    localStorage.setItem("shopStocks", JSON.stringify(parsed.stocks || new Array()));
    localStorage.setItem("shopExpenses", JSON.stringify(parsed.expenses || new Array()));
    localStorage.setItem("shopBatches", JSON.stringify(parsed.batches || new Array()));
    localStorage.setItem("shopAgentBalances", JSON.stringify(parsed.agentBalances || { cash: 0, mtn: 0, airtel: 0, bank: 0 }));
    localStorage.setItem("shopPoultryFlocks", JSON.stringify(parsed.poultryFlocks || new Array()));
    localStorage.setItem("shopPoultryEggsCollected", String(parsed.poultryEggsCollected || 0));
    localStorage.setItem("shopPoultryFeedBagsUsed", String(parsed.poultryFeedBagsUsed || 0));
    localStorage.setItem("shopCattleList", JSON.stringify(parsed.cattleList || new Array()));
    localStorage.setItem("shopWorkersList", JSON.stringify(parsed.workersList || new Array()));
    localStorage.setItem("shopMonthlyArchive", JSON.stringify(parsed.monthlyArchive || new Array()));
    location.reload();
  }
}

function restoreFromCloud() {
  document.getElementById("restorePhoneInput").value = ownerPhone || "";
  document.getElementById("restoreStepPhone").classList.remove("hidden");
  document.getElementById("restoreStepPick").classList.add("hidden");
  document.getElementById("restoreModalMsg").innerText = "";
  document.getElementById("dukabookRestoreModal").classList.remove("hidden");
}

function closeRestoreModal() { document.getElementById("dukabookRestoreModal").classList.add("hidden"); }
function selectCloudShopByIndex(idx) { if (foundCloudShopsCache[idx]) applyRestoredShopObject(foundCloudShopsCache[idx]); }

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
            if (Array.isArray(shopList) && shopList.length > 0) {
              let seen = {};
              let deduped = new Array();
              for (let i = 0; i < shopList.length; i++) {
                let k = normalizeItemKey(shopList[i].businessName || "");
                if (!seen[k]) {
                  seen[k] = true;
                  deduped.push(shopList[i]);
                }
              }
              if (deduped.length === 1) {
                applyRestoredShopObject(deduped[0]);
              } else {
                foundCloudShopsCache = deduped;
                msgBox.innerText = "";
                let btnsContainer = document.getElementById("restoreBusinessButtons");
                btnsContainer.textContent = "";
                for (let j = 0; j < deduped.length; j++) {
                  let btn = document.createElement("button");
                  btn.className = "btn";
                  btn.style.marginBottom = "6px";
                  btn.style.textAlign = "left";
                  btn.textContent = (j + 1) + ". " + (deduped[j].businessName || "Business");
                  btn.onclick = (function(idx) { return function() { selectCloudShopByIndex(idx); }; })(j);
                  btnsContainer.appendChild(btn);
                }
                document.getElementById("restoreStepPhone").classList.add("hidden");
                document.getElementById("restoreStepPick").classList.remove("hidden");
              }
            } else {
              msgBox.style.color = "#dc2626";
              msgBox.innerText = "No cloud backup found for that phone number.";
            }
          });
        }
      })
      .catch(function() { msgBox.innerText = "No internet connection."; });
  }
}

function openAdminView() {
  let cleanMyPhone = ownerPhone.replace(/[^0-9]/g, "");
  if (cleanMyPhone.slice(-9) === "702671719" || window.location.search.indexOf("admin=true") !== -1) {
    let secretPass = prompt("Enter DukaBook Admin Secret Password:");
    if (secretPass && secretPass.trim() !== "") {
      fetch(API_BASE + "/admin/shops/" + encodeURIComponent(secretPass.trim()))
        .then(function(res) {
          if (res.ok) {
            res.json().then(function(shopsList) {
              document.getElementById("adminTotalShops").innerText = shopsList.length;
              let tbody = document.getElementById("adminShopsTable");
              tbody.textContent = "";
              for (let i = 0; i < shopsList.length; i++) {
                let item = shopsList[i];
                let stockCount = 0;
                let salesSum = 0;
                if (item.fullBackupJson) {
                  try {
                    let b = JSON.parse(item.fullBackupJson);
                    stockCount = (b.stocks || new Array()).length;
                    for (let j = 0; j < (b.sales || new Array()).length; j++) {
                      salesSum += (b.sales[j].amount || 0);
                    }
                  } catch (e) {}
                }
                let tr = document.createElement("tr");
                let vals = [
                  (item.businessName || "Shop") + " (" + (item.ownerName || "") + ")",
                  (item.ownerPhone || ""),
                  String(stockCount),
                  salesSum.toLocaleString(),
                  (item.lastActive || "")
                ];
                for (let c = 0; c < vals.length; c++) {
                  let td = document.createElement("td");
                  td.style.border = "1px solid #cbd5e1";
                  td.style.padding = "6px";
                  td.textContent = vals[c];
                  tr.appendChild(td);
                }
                tbody.appendChild(tr);
              }
              document.getElementById("adminModalBox").classList.remove("hidden");
            });
          } else {
            alert("Wrong Admin Password.");
          }
        })
        .catch(function() { alert("Could not connect to server."); });
    }
  }
}

function closeAdminView() { document.getElementById("adminModalBox").classList.add("hidden"); }

function updateClock() {
  checkAutomaticNewDay();
  document.getElementById("liveDateTime").innerText = getCurrentDateTime();
}

if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js");
window.addEventListener("online", function() { triggerCloudBackup(false); });
window.addEventListener("offline", function() { updateSyncBadge(false); });
setInterval(function() { if (navigator.onLine && hasPendingSync) triggerCloudBackup(false); }, 15000);

checkAutomaticNewDay();
applyLanguage();
applyBusinessBranding();
checkOnboardingStatus();
updateClock();
setInterval(updateClock, 1000);
updateHomeScreen();
updateSalesScreen();
updateStockScreen();
updateDebtScreen();
updateSyncBadge(!hasPendingSync);

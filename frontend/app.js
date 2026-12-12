const API_BASE = "http://localhost:8080/api";
const APP_VERSION = "2.1";

let sales = JSON.parse(localStorage.getItem("shopSales")) || [];
let debts = JSON.parse(localStorage.getItem("shopDebts")) || [];
let stocks = JSON.parse(localStorage.getItem("shopStocks")) || [];
let expenses = JSON.parse(localStorage.getItem("shopExpenses")) || [];
let batches = JSON.parse(localStorage.getItem("shopBatches")) || [];
let templates = JSON.parse(localStorage.getItem("shopBatchTemplates")) || [
  { name: "Book Binding Standard", steps: ["Buy Papers", "Ruling", "Counting", "Sewing", "Binding Glue", "Wrapping"] }
];

let businessName = localStorage.getItem("shopBusinessName") || "DukaBook Co-Manager";
let ownerPin = localStorage.getItem("shopOwnerPin") || "1234";
let ownerPhone = localStorage.getItem("shopOwnerPhone") || "";
let showProfit = false;

let cashSalesTotal = 0;
let momoSalesTotal = 0;
let allSalesTotal = 0;
let expensesGrandTotal = 0;
let drawerCashExpected = 0;
let trueNetProfit = 0;
let totalExpectedStockSales = 0;
let totalMabanjaOwed = 0;

function applyBusinessBranding() {
  let headerTitle = document.querySelector(".header-bar h1");
  if (headerTitle) {
    headerTitle.innerText = businessName;
  }
  document.title = businessName + " — DukaBook";
}
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").then(function(reg) {
    reg.onupdatefound = function() {
      let newWorker = reg.installing;
      newWorker.onstatechange = function() {
        if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
          alert("DukaBook has been updated to Version " + APP_VERSION + "! Reopen the app to use the latest features.");
        }
      };
    };
  });
}

let savedVersion = localStorage.getItem("dukabookVersion");
if (savedVersion !== APP_VERSION) {
  localStorage.setItem("dukabookVersion", APP_VERSION);
  if (savedVersion !== null) {
    alert("DukaBook updated to Version " + APP_VERSION + "!");
  }
}

function syncToBackend(endpoint, payload) {
  fetch(API_BASE + endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  }).catch(function() {
    console.log("Offline mode: saved locally in browser.");
  });
}

function registerShopUser() {
  syncToBackend("/register-shop", {
    businessName: businessName,
    ownerPhone: ownerPhone,
    appVersion: APP_VERSION,
    lastActive: getCurrentDateTime()
  });
}
function pullFromMySQL() {
  fetch(API_BASE + "/all")
    .then(function(res) { return res.json(); })
    .then(function(data) {
      if (data.stocks && data.stocks.length > 0) {
        stocks = data.stocks;
        localStorage.setItem("shopStocks", JSON.stringify(stocks));
      }
      if (data.sales && data.sales.length > 0) {
        sales = data.sales;
        localStorage.setItem("shopSales", JSON.stringify(sales));
      }
      if (data.debts && data.debts.length > 0) {
        debts = data.debts;
        localStorage.setItem("shopDebts", JSON.stringify(debts));
      }
      if (data.expenses && data.expenses.length > 0) {
        expenses = data.expenses;
        localStorage.setItem("shopExpenses", JSON.stringify(expenses));
      }
      updateStockScreen();
      updateSalesScreen();
      updateDebtScreen();
      updateExpenseScreen();
    })
    .catch(function() {
      console.log("Running offline with localStorage.");
    });
}

function getCurrentDateTime() {
  let now = new Date();
  let dateStr = now.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  let timeStr = now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
  return dateStr + " • " + timeStr;
}

function updateClock() {
  let stamp = getCurrentDateTime();
  document.getElementById("liveDateTime").innerText = stamp;
  document.getElementById("reportDateLabel").innerText = stamp;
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
  } else if (pageName === "BATCH") {
    document.getElementById("pageBatch").classList.remove("hidden");
    document.getElementById("tabBatch").classList.add("nav-active");
  } else if (pageName === "DEBTS") {
    document.getElementById("pageDebt").classList.remove("hidden");
    document.getElementById("tabDebt").classList.add("nav-active");
  } else {
    document.getElementById("pageExpenses").classList.remove("hidden");
    document.getElementById("tabExpenses").classList.add("nav-active");
    updateReportsScreen();
  }
}

function calculateTotals() {
  cashSalesTotal = 0;
  momoSalesTotal = 0;
  let grossProfit = 0;
  expensesGrandTotal = 0;
  totalExpectedStockSales = 0;
  totalMabanjaOwed = 0;

  for (let i = 0; i < sales.length; i++) {
    let s = sales[i];
    if (s.method === "CASH") {
      cashSalesTotal = cashSalesTotal + s.amount;
    } else {
      momoSalesTotal = momoSalesTotal + s.amount;
    }
    grossProfit = grossProfit + (s.amount - (s.cost || 0));
  }

  for (let j = 0; j < expenses.length; j++) {
    expensesGrandTotal = expensesGrandTotal + expenses[j].amount;
  }

  for (let k = 0; k < stocks.length; k++) {
    totalExpectedStockSales = totalExpectedStockSales + Math.round(stocks[k].qty * stocks[k].price);
  }

  for (let m = 0; m < debts.length; m++) {
    totalMabanjaOwed = totalMabanjaOwed + debts[m].amount;
  }

  allSalesTotal = cashSalesTotal + momoSalesTotal;
  drawerCashExpected = cashSalesTotal - expensesGrandTotal;
  trueNetProfit = grossProfit - expensesGrandTotal;
}
function updateStockAlertBanner() {
  let alertBox = document.getElementById("stockAlertBox");
  let lowList = [];

  for (let i = 0; i < stocks.length; i++) {
    if (stocks[i].qty <= 5) {
      lowList.push(stocks[i].name + " (" + stocks[i].qty + " left)");
    }
  }

  if (lowList.length > 0) {
    alertBox.className = "alert-banner";
    alertBox.innerHTML = "LOW STOCK ALERT: " + lowList.join(", ") + " — Restock soon!";
  } else if (stocks.length === 0) {
    alertBox.className = "alert-ok";
    alertBox.innerHTML = "Welcome to " + businessName + "! Go to Page 2 (Stock) to add your shop items.";
  } else {
    alertBox.className = "alert-ok";
    alertBox.innerHTML = "All " + stocks.length + " shop items are well stocked (" + totalExpectedStockSales.toLocaleString() + " UGX on shelf).";
  }
}

function populateSaleStockDropdown() {
  let selectBox = document.getElementById("saleStockSelect");
  let html = "<option value='CUSTOM'>-- Or Type Custom / Quick Item Below --</option>";

  for (let i = 0; i < stocks.length; i++) {
    let s = stocks[i];
    html += "<option value='" + i + "'>" + s.name + " (" + s.qty + " left @ " + s.price.toLocaleString() + " UGX)</option>";
  }
  selectBox.innerHTML = html;
}

function autoFillSaleItem() {
  let selectedIdx = document.getElementById("saleStockSelect").value;
  let qtyVal = parseFloat(document.getElementById("saleQty").value) || 1;

  if (selectedIdx !== "CUSTOM") {
    let item = stocks[parseInt(selectedIdx)];
    document.getElementById("itemName").value = item.name;
    document.getElementById("itemAmount").value = Math.round(item.price * qtyVal);
    document.getElementById("itemCost").value = Math.round((item.cost || 0) * qtyVal);
  } else {
    document.getElementById("itemName").value = "";
    document.getElementById("itemAmount").value = "";
    document.getElementById("itemCost").value = "";
  }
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
  let qtySold = parseFloat(document.getElementById("saleQty").value) || 1;
  let amountInput = parseInt(document.getElementById("itemAmount").value);
  let costInput = parseInt(document.getElementById("itemCost").value) || 0;
  let methodInput = document.getElementById("payMethod").value;
  let nowStamp = getCurrentDateTime();

  if (itemInput !== "" && !isNaN(amountInput) && amountInput > 0 && qtySold > 0) {
    let stockIndexNum = -1;
    let canSave = true;

    if (selectedIdx !== "CUSTOM") {
      stockIndexNum = parseInt(selectedIdx);
      if (stocks[stockIndexNum].qty >= qtySold) {
        stocks[stockIndexNum].qty = stocks[stockIndexNum].qty - qtySold;
        localStorage.setItem("shopStocks", JSON.stringify(stocks));
        syncToBackend("/stocks", stocks[stockIndexNum]);
      } else {
        alert("Not enough stock! Only " + stocks[stockIndexNum].qty + " left.");
        canSave = false;
      }
    }

    if (canSave) {
      let existingIndex = -1;
      for (let i = 0; i < sales.length; i++) {
        let savedTitle = sales[i].name || sales[i].item || "";
        if (savedTitle.toLowerCase() === itemInput.toLowerCase() && sales[i].method === methodInput) {
          existingIndex = i;
        }
      }

      let saleRecord = {
        name: itemInput,
        qty: qtySold,
        stockIdx: stockIndexNum,
        amount: amountInput,
        cost: costInput,
        method: methodInput,
        recordedAt: nowStamp
      };

      if (existingIndex !== -1) {
        sales[existingIndex].name = itemInput;
        sales[existingIndex].qty = (sales[existingIndex].qty || 1) + qtySold;
        sales[existingIndex].amount = sales[existingIndex].amount + amountInput;
        sales[existingIndex].cost = (sales[existingIndex].cost || 0) + costInput;
        sales[existingIndex].recordedAt = nowStamp;
        saleRecord = sales[existingIndex];
      } else {
        sales.unshift(saleRecord);
      }

      localStorage.setItem("shopSales", JSON.stringify(sales));
      syncToBackend("/sales", saleRecord);

      document.getElementById("saleStockSelect").value = "CUSTOM";
      document.getElementById("itemName").value = "";
      document.getElementById("saleQty").value = "1";
      document.getElementById("itemAmount").value = "";
      document.getElementById("itemCost").value = "";

      updateStockScreen();
      updateSalesScreen();
    }
  } else {
    alert("Please enter a valid item, quantity, and selling price.");
  }
}

function voidSale(index) {
  let s = sales[index];
  let displayTitle = s.name || s.item || "Item";
  let displayQty = s.qty || 1;
  let enteredPin = prompt("Enter 4-Digit Owner PIN to VOID '" + displayTitle + "' (Qty: " + displayQty + " | " + s.amount.toLocaleString() + " UGX):");
  if (enteredPin === ownerPin) {
    if (s.stockIdx !== undefined && s.stockIdx >= 0 && stocks[s.stockIdx]) {
      stocks[s.stockIdx].qty = stocks[s.stockIdx].qty + displayQty;
      localStorage.setItem("shopStocks", JSON.stringify(stocks));
      syncToBackend("/stocks", stocks[s.stockIdx]);
    }
    sales.splice(index, 1);
    localStorage.setItem("shopSales", JSON.stringify(sales));
    updateStockScreen();
    updateSalesScreen();
  } else {
    alert("Access Denied: Only the Shop Owner can void a sale.");
  }
}
function updateSalesScreen() {
  calculateTotals();
  let listHTML = "";

  for (let i = 0; i < sales.length; i++) {
    let current = sales[i];
    let safeName = current.name || current.item || "Quick Sale";
    let safeQty = current.qty || 1;
    let safeTime = current.recordedAt || current.time || "Earlier";

    listHTML += "<tr>";
    listHTML += "<td><strong>" + safeName + "</strong><span class='time-tag'>" + safeTime + "</span></td>";
    listHTML += "<td>" + safeQty + "</td>";
    listHTML += "<td>" + current.method + "</td>";
    listHTML += "<td>" + current.amount.toLocaleString() + "</td>";
    listHTML += "<td><button class='mini-btn bg-red' onclick='voidSale(" + i + ")'>Void</button></td>";
    listHTML += "</tr>";
  }

  document.getElementById("cashTotal").innerText = drawerCashExpected.toLocaleString();
  document.getElementById("momoTotal").innerText = momoSalesTotal.toLocaleString();
  document.getElementById("grandTotal").innerText = allSalesTotal.toLocaleString();
  document.getElementById("expectedShelfSales").innerText = totalExpectedStockSales.toLocaleString();

  if (showProfit) {
    document.getElementById("netProfitDisplay").innerText = trueNetProfit.toLocaleString() + " UGX";
    document.getElementById("netProfitDisplay").className = "profit-text";
  } else {
    document.getElementById("netProfitDisplay").innerText = "*** Locked (PIN) ***";
    document.getElementById("netProfitDisplay").className = "";
  }

  document.getElementById("salesList").innerHTML = listHTML;
  updateStockAlertBanner();
  updateReportsScreen();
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
    let matchesClass = (selectedFilter === "ALL" || itemClass === selectedFilter);
    let matchesSearch = (s.name.toLowerCase().indexOf(searchText) !== -1 || itemClass.toLowerCase().indexOf(searchText) !== -1);

    if (matchesClass && matchesSearch) {
      let warningClass = s.qty <= 5 ? "low-text" : "";
      let itemExpectedTotal = Math.round(s.qty * s.price);
      stockHTML += "<tr>";
      stockHTML += "<td><span class='badge'>" + itemClass + "</span><br><strong>" + s.name + "</strong><br><span class='" + warningClass + "'>" + s.qty + " left</span><br><small>Exp: " + itemExpectedTotal.toLocaleString() + " UGX</small></td>";
      stockHTML += "<td>" + s.price.toLocaleString() + "</td>";
      stockHTML += "<td>";
      stockHTML += "<button class='mini-btn bg-teal' onclick='restockItem(" + i + ")'>+Restock</button>";
      stockHTML += "<button class='mini-btn bg-slate' onclick='editItemPrice(" + i + ")'>Edit Price</button>";
      stockHTML += "</td></tr>";
    }
  }

  document.getElementById("stockCount").innerText = stocks.length;
  document.getElementById("stockExpectedValue").innerText = totalExpectedStockSales.toLocaleString();
  document.getElementById("stockList").innerHTML = stockHTML;
  updateStockAlertBanner();
}
function addBulkItem() {
  let bClass = document.getElementById("bulkClass").value.trim() || "General";
  let bName = document.getElementById("bulkName").value.trim();
  let bQty = parseFloat(document.getElementById("bulkQty").value);
  let bCost = parseInt(document.getElementById("bulkCost").value) || 0;
  let bPrice = parseInt(document.getElementById("bulkPrice").value);

  if (bName !== "" && !isNaN(bQty) && bQty > 0 && !isNaN(bPrice) && bPrice > 0) {
    let existingIndex = -1;
    for (let i = 0; i < stocks.length; i++) {
      if (stocks[i].name.trim().toLowerCase() === bName.toLowerCase()) {
        existingIndex = i;
      }
    }

    if (existingIndex !== -1) {
      stocks[existingIndex].qty = stocks[existingIndex].qty + bQty;
      stocks[existingIndex].category = bClass;
      if (bCost > 0) {
        stocks[existingIndex].cost = bCost;
      }
      stocks[existingIndex].price = bPrice;
      localStorage.setItem("shopStocks", JSON.stringify(stocks));
      syncToBackend("/stocks", stocks[existingIndex]);
    } else {
      let newStock = { category: bClass, name: bName, qty: bQty, cost: bCost, price: bPrice };
      stocks.unshift(newStock);
      localStorage.setItem("shopStocks", JSON.stringify(stocks));
      syncToBackend("/stocks", newStock);
    }

    document.getElementById("bulkName").value = "";
    document.getElementById("bulkQty").value = "";
    document.getElementById("bulkCost").value = "";
    document.getElementById("bulkPrice").value = "";
    updateStockScreen();
    updateSalesScreen();
  } else {
    alert("Please enter valid item details.");
  }
}

function restockItem(index) {
  let s = stocks[index];
  let addedQty = parseFloat(prompt("Current stock for '" + s.name + "' is " + s.qty + ".\nHow many NEW units arrived?"));

  if (!isNaN(addedQty) && addedQty > 0) {
    s.qty = s.qty + addedQty;
    localStorage.setItem("shopStocks", JSON.stringify(stocks));
    syncToBackend("/stocks", s);
    updateStockScreen();
    updateSalesScreen();
  }
}

function editItemPrice(index) {
  let s = stocks[index];
  let newPrice = parseInt(prompt("Current price for '" + s.name + "' is " + s.price.toLocaleString() + " UGX.\nEnter new selling price (UGX):", s.price));

  if (!isNaN(newPrice) && newPrice > 0) {
    s.price = newPrice;
    localStorage.setItem("shopStocks", JSON.stringify(stocks));
    syncToBackend("/stocks", s);
    updateStockScreen();
    updateSalesScreen();
  }
}
function populateTemplateDropdown() {
  let sel = document.getElementById("batchTemplateSelect");
  let html = "<option value='CUSTOM'>-- Pick Saved Process Template (or Custom) --</option>";
  for (let i = 0; i < templates.length; i++) {
    html += "<option value='" + i + "'>" + templates[i].name + " (" + templates[i].steps.length + " steps)</option>";
  }
  sel.innerHTML = html;
}

function saveProcessTemplate() {
  let tName = document.getElementById("templateName").value.trim();
  let tRawSteps = document.getElementById("templateSteps").value.trim();

  if (tName !== "" && tRawSteps !== "") {
    let splitSteps = tRawSteps.split(",");
    let cleanSteps = [];
    for (let i = 0; i < splitSteps.length; i++) {
      let sTrim = splitSteps[i].trim();
      if (sTrim !== "") {
        cleanSteps.push(sTrim);
      }
    }
    templates.unshift({ name: tName, steps: cleanSteps });
    localStorage.setItem("shopBatchTemplates", JSON.stringify(templates));
    document.getElementById("templateName").value = "";
    document.getElementById("templateSteps").value = "";
    populateTemplateDropdown();
    alert("Saved process template '" + tName + "'!");
  } else {
    alert("Please enter both a Process Name and comma-separated steps.");
  }
}

function applyBatchTemplate() {
  let idx = document.getElementById("batchTemplateSelect").value;
  if (idx !== "CUSTOM") {
    let chosen = templates[parseInt(idx)];
    document.getElementById("batchProductName").value = chosen.name;
  }
}

function startNewBatch() {
  let pName = document.getElementById("batchProductName").value.trim();
  let pQty = parseInt(document.getElementById("batchTargetQty").value);
  let tmplIdx = document.getElementById("batchTemplateSelect").value;
  let planned = [];

  if (tmplIdx !== "CUSTOM") {
    planned = templates[parseInt(tmplIdx)].steps.slice();
  }

  if (pName !== "" && !isNaN(pQty) && pQty > 0) {
    let newBatch = {
      name: pName,
      targetQty: pQty,
      totalSpent: 0,
      plannedSteps: planned,
      completedSteps: [],
      startedAt: getCurrentDateTime()
    };
    batches.unshift(newBatch);
    localStorage.setItem("shopBatches", JSON.stringify(batches));
    syncToBackend("/batches", {
      productName: pName,
      targetQty: pQty,
      totalSpent: 0,
      plannedSteps: JSON.stringify(planned),
      completedSteps: "[]",
      startedAt: newBatch.startedAt
    });

    document.getElementById("batchProductName").value = "";
    document.getElementById("batchTargetQty").value = "";
    document.getElementById("batchTemplateSelect").value = "CUSTOM";
    updateBatchScreen();
  } else {
    alert("Please enter the product name and target quantity.");
  }
}

function addBatchStep(batchIndex) {
  let stepNameInput = document.getElementById("stepName_" + batchIndex).value.trim();
  let stepCostInput = parseInt(document.getElementById("stepCost_" + batchIndex).value);

  if (stepNameInput !== "" && !isNaN(stepCostInput) && stepCostInput > 0) {
    batches[batchIndex].completedSteps.push({
      stage: stepNameInput,
      cost: stepCostInput,
      time: getCurrentDateTime()
    });
    batches[batchIndex].totalSpent = batches[batchIndex].totalSpent + stepCostInput;
    localStorage.setItem("shopBatches", JSON.stringify(batches));
    updateBatchScreen();
  } else {
    alert("Please enter the stage name and its cost.");
  }
}

function finishBatch(batchIndex) {
  let b = batches[batchIndex];
  let finalGoodQty = parseInt(prompt("How many good finished units of '" + b.name + "' are ready to sell?", b.targetQty));

  if (!isNaN(finalGoodQty) && finalGoodQty > 0) {
    let unitProductionCost = Math.round(b.totalSpent / finalGoodQty);
    let unitSellPrice = parseInt(prompt("Total spent: " + b.totalSpent.toLocaleString() + " UGX.\nCost per 1 unit: " + unitProductionCost.toLocaleString() + " UGX.\n\nEnter Selling Price per 1 unit (UGX):"));

    if (!isNaN(unitSellPrice) && unitSellPrice > 0) {
      let finishedStock = {
        category: "Stationery & Books",
        name: b.name,
        qty: finalGoodQty,
        cost: unitProductionCost,
        price: unitSellPrice
      };
      stocks.unshift(finishedStock);
      localStorage.setItem("shopStocks", JSON.stringify(stocks));
      syncToBackend("/stocks", finishedStock);

      batches.splice(batchIndex, 1);
      localStorage.setItem("shopBatches", JSON.stringify(batches));
      updateBatchScreen();
      updateStockScreen();
      updateSalesScreen();
      alert("Batch completed! " + finalGoodQty + " units moved to Stock.");
    }
  }
}

function updateBatchScreen() {
  populateTemplateDropdown();
  let batchHTML = "";

  for (let i = 0; i < batches.length; i++) {
    let b = batches[i];
    let doneList = b.completedSteps || b.steps || [];
    let planList = b.plannedSteps || [];
    let nextStepIndex = doneList.length;
    let autoNextStepName = nextStepIndex < planList.length ? planList[nextStepIndex] : "";
    let estUnitCost = b.targetQty > 0 ? Math.round(b.totalSpent / b.targetQty) : 0;

    batchHTML += "<div class='batch-card'>";
    batchHTML += "<strong>" + b.name + "</strong> (Target: " + b.targetQty + " units)<br>";
    batchHTML += "<small>Spent So Far: <strong>" + b.totalSpent.toLocaleString() + " UGX</strong> (~" + estUnitCost.toLocaleString() + " UGX/unit)</small>";

    if (planList.length > 0) {
      batchHTML += "<div style='margin:8px 0;'>";
      for (let p = 0; p < planList.length; p++) {
        let pillClass = "step-pill";
        let prefix = (p + 1) + ". ";
        if (p < nextStepIndex) {
          pillClass = "step-pill step-done";
          prefix = "✓ ";
        } else if (p === nextStepIndex) {
          pillClass = "step-pill step-current";
          prefix = "▶ Next: ";
        }
        batchHTML += "<span class='" + pillClass + "'>" + prefix + planList[p] + "</span> ";
      }
      batchHTML += "</div>";
    }

    if (doneList.length > 0) {
      batchHTML += "<ul style='margin: 6px 0; padding-left: 18px; font-size: 12px;'>";
      for (let s = 0; s < doneList.length; s++) {
        batchHTML += "<li>" + doneList[s].stage + " - " + doneList[s].cost.toLocaleString() + " UGX</li>";
      }
      batchHTML += "</ul>";
    }

    batchHTML += "<label>Current / Next Step Name</label>";
    batchHTML += "<input type='text' id='stepName_" + i + "' value='" + autoNextStepName + "' placeholder='Enter stage name'>";
    batchHTML += "<label>Cost for this Step (UGX)</label>";
    batchHTML += "<input type='number' id='stepCost_" + i + "' placeholder='e.g. 15000'>";
    batchHTML += "<button class='btn btn-purple' onclick='addBatchStep(" + i + ")'>Save Step & Move to Next</button>";
    batchHTML += "<button class='btn btn-green' onclick='finishBatch(" + i + ")'>Finish All Steps & Move to Stock</button>";
    batchHTML += "</div>";
  }

  document.getElementById("batchContainer").innerHTML = batchHTML;
}
function updateDebtScreen() {
  let totalOwed = 0;
  let debtHTML = "";

  for (let i = 0; i < debts.length; i++) {
    let d = debts[i];
    totalOwed = totalOwed + d.amount;
    let cName = d.customerName || d.name;
    let cItems = d.items || d.item;
    let debtDate = d.recordedAt || d.time || "Recorded";
    debtHTML += "<tr>";
    debtHTML += "<td><strong>" + cName + "</strong><br><small>" + cItems + "</small><span class='time-tag'>" + debtDate + "</span></td>";
    debtHTML += "<td>" + d.amount.toLocaleString() + "</td>";
    debtHTML += "<td>";
    debtHTML += "<button class='mini-btn bg-green' onclick='sendReminder(" + i + ")'>Remind</button>";
    debtHTML += "<button class='mini-btn bg-slate' onclick='markPaid(" + i + ")'>Paid</button>";
    debtHTML += "</td></tr>";
  }

  document.getElementById("totalDebt").innerText = totalOwed.toLocaleString();
  document.getElementById("debtCount").innerText = debts.length;
  document.getElementById("debtList").innerHTML = debtHTML;
  updateReportsScreen();
}

function addDebt() {
  let nameVal = document.getElementById("debtorName").value;
  let phoneVal = document.getElementById("debtorPhone").value;
  let itemVal = document.getElementById("debtItem").value;
  let amountVal = parseInt(document.getElementById("debtAmount").value);

  if (nameVal !== "" && phoneVal !== "" && !isNaN(amountVal) && amountVal > 0) {
    let newDebt = { customerName: nameVal, phone: phoneVal, items: itemVal, amount: amountVal, recordedAt: getCurrentDateTime() };
    debts.unshift(newDebt);
    localStorage.setItem("shopDebts", JSON.stringify(debts));
    syncToBackend("/debts", newDebt);

    document.getElementById("debtorName").value = "";
    document.getElementById("debtorPhone").value = "";
    document.getElementById("debtItem").value = "";
    document.getElementById("debtAmount").value = "";
    updateDebtScreen();
  } else {
    alert("Please fill in the customer name, phone number, and amount.");
  }
}

function sendReminder(index) {
  let d = debts[index];
  let cName = d.customerName || d.name;
  let cItems = d.items || d.item;
  let message = "Hello " + cName + ", polite reminder from " + businessName + " regarding your Mabanja balance of " + d.amount.toLocaleString() + " UGX for " + cItems + ". Thank you!";
  let whatsappLink = "https://wa.me" + d.phone + "?text=" + encodeURIComponent(message);
  window.open(whatsappLink, "_blank");
}

function markPaid(index) {
  let d = debts[index];
  let cName = d.customerName || d.name;
  if (confirm("Did " + cName + " pay " + d.amount.toLocaleString() + " UGX? This will add it to today's cash drawer.")) {
    let paidRecord = { name: "Mabanja Paid: " + cName, qty: 1, stockIdx: -1, amount: d.amount, cost: 0, method: "CASH", recordedAt: getCurrentDateTime() };
    sales.unshift(paidRecord);
    localStorage.setItem("shopSales", JSON.stringify(sales));
    syncToBackend("/sales", paidRecord);

    debts.splice(index, 1);
    localStorage.setItem("shopDebts", JSON.stringify(debts));
    updateSalesScreen();
    updateDebtScreen();
  }
}

function updateExpenseScreen() {
  let totalExp = 0;
  let expHTML = "";

  for (let i = 0; i < expenses.length; i++) {
    let e = expenses[i];
    totalExp = totalExp + e.amount;
    let expTime = e.recordedAt || e.time || "Today";
    expHTML += "<tr><td><strong>" + e.reason + "</strong><span class='time-tag'>" + expTime + "</span></td><td>- " + e.amount.toLocaleString() + " UGX</td></tr>";
  }

  document.getElementById("expenseTotal").innerText = totalExp.toLocaleString();
  document.getElementById("expenseList").innerHTML = expHTML;
  updateSalesScreen();
}

function addExpense() {
  let reasonVal = document.getElementById("expReason").value;
  let amountVal = parseInt(document.getElementById("expAmount").value);

  if (reasonVal !== "" && !isNaN(amountVal) && amountVal > 0) {
    let newExp = { reason: reasonVal, amount: amountVal, recordedAt: getCurrentDateTime() };
    expenses.unshift(newExp);
    localStorage.setItem("shopExpenses", JSON.stringify(expenses));
    syncToBackend("/expenses", newExp);

    document.getElementById("expReason").value = "";
    document.getElementById("expAmount").value = "";
    updateExpenseScreen();
  } else {
    alert("Please enter a valid expense reason and amount.");
  }
}
function updateReportsScreen() {
  calculateTotals();
  document.getElementById("repCashSales").innerText = cashSalesTotal.toLocaleString();
  document.getElementById("repMomoSales").innerText = momoSalesTotal.toLocaleString();
  document.getElementById("repTotalSales").innerText = allSalesTotal.toLocaleString();
  document.getElementById("repExpenses").innerText = expensesGrandTotal.toLocaleString();
  document.getElementById("repDrawerCash").innerText = drawerCashExpected.toLocaleString();
  document.getElementById("repShelfSales").innerText = totalExpectedStockSales.toLocaleString();
  document.getElementById("repMabanja").innerText = totalMabanjaOwed.toLocaleString();

  if (showProfit) {
    document.getElementById("repNetProfit").innerText = trueNetProfit.toLocaleString() + " UGX";
    document.getElementById("repNetProfit").className = "profit-text";
  } else {
    document.getElementById("repNetProfit").innerText = "*** Locked (Unlock on Page 1) ***";
    document.getElementById("repNetProfit").className = "";
  }
}

function buildClosingReportText() {
  calculateTotals();
  let txt = "========================================\n";
  txt += "    " + businessName.toUpperCase() + "\n";
  txt += "    DAILY CLOSING REPORT\n";
  txt += "    Date: " + getCurrentDateTime() + "\n";
  txt += "========================================\n\n";
  txt += "1. FINANCIAL SUMMARY\n";
  txt += "- Physical Cash Sales:   " + cashSalesTotal.toLocaleString() + " UGX\n";
  txt += "- MoMo / Airtel Sales:   " + momoSalesTotal.toLocaleString() + " UGX\n";
  txt += "- Gross Day Sales:       " + allSalesTotal.toLocaleString() + " UGX\n";
  txt += "- Cash Expenses:       - " + expensesGrandTotal.toLocaleString() + " UGX\n";
  txt += "- Expected Cash Drawer:  " + drawerCashExpected.toLocaleString() + " UGX\n";
  txt += "- Shelf Stock Value:     " + totalExpectedStockSales.toLocaleString() + " UGX\n";
  txt += "- Unpaid Mabanja Total:  " + totalMabanjaOwed.toLocaleString() + " UGX\n";
  txt += "- True Net Profit:       " + trueNetProfit.toLocaleString() + " UGX\n\n";
  txt += "2. ITEMS SOLD TODAY\n";
  for (let i = 0; i < sales.length; i++) {
    let s = sales[i];
    txt += "* " + (s.name || s.item) + " (Qty: " + (s.qty || 1) + ") - " + s.amount.toLocaleString() + " UGX [" + s.method + "]\n";
  }
  txt += "\n3. CASH EXPENSES\n";
  for (let j = 0; j < expenses.length; j++) {
    txt += "* " + expenses[j].reason + " - " + expenses[j].amount.toLocaleString() + " UGX\n";
  }
  txt += "\n========================================\n";
  return txt;
}

function shareOrDownloadFile(filename, textContent, mimeType) {
  let blob = new Blob([textContent], { type: mimeType });
  let fileObj = new File([blob], filename, { type: mimeType });

  if (navigator.canShare && navigator.canShare({ files: [fileObj] })) {
    navigator.share({
      files: [fileObj],
      title: filename
    }).catch(function() {
      console.log("Share cancelled.");
    });
  } else {
    let url = URL.createObjectURL(blob);
    let a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function() { URL.revokeObjectURL(url); }, 2000);
  }
}

function printClosingReport() {
  updateReportsScreen();
  window.print();
}

function downloadReportDocument() {
  let reportContent = buildClosingReportText();
  let dateSlug = new Date().toISOString().slice(0, 10);
  shareOrDownloadFile("DukaBook_Report_" + dateSlug + ".txt", reportContent, "text/plain");
}

function toggleProfitView() {
  if (showProfit) {
    showProfit = false;
    updateSalesScreen();
  } else {
    let enteredPin = prompt("Enter 4-Digit Owner PIN to view Net Profit:");
    if (enteredPin === ownerPin) {
      showProfit = true;
      updateSalesScreen();
    } else {
      alert("Incorrect Owner PIN.");
    }
  }
}

function sendWhatsAppReport() {
  let report = buildClosingReportText();
  let waUrl = "https://wa.me" + ownerPhone + "?text=" + encodeURIComponent(report);
  window.open(waUrl, "_blank");
}
function closeDay() {
  let enteredPin = prompt("Enter 4-Digit Owner PIN to Close & Reset Day:");
  if (enteredPin === ownerPin) {
    if (confirm("Reset today's sales and expenses to start a fresh day?")) {
      sales = [];
      expenses = [];
      localStorage.removeItem("shopSales");
      localStorage.removeItem("shopExpenses");
      showProfit = false;
      updateSalesScreen();
      updateExpenseScreen();
    }
  } else {
    alert("Access Denied: Only the Shop Owner can reset the day.");
  }
}

function saveOwnerSettings() {
  let currentPinCheck = prompt("Enter current Owner PIN (Default is 1234) to update settings:");
  if (currentPinCheck === ownerPin) {
    let newBizName = prompt("Enter your Business / Shop Name:", businessName);
    if (newBizName !== null && newBizName.trim() !== "") {
      businessName = newBizName.trim();
      localStorage.setItem("shopBusinessName", businessName);
      applyBusinessBranding();
    }

    let phoneInput = document.getElementById("ownerPhoneInput").value.trim();
    let pinInput = document.getElementById("newPinInput").value.trim();

    if (phoneInput !== "") {
      ownerPhone = phoneInput;
      localStorage.setItem("shopOwnerPhone", ownerPhone);
    }
    if (pinInput.length === 4) {
      ownerPin = pinInput;
      localStorage.setItem("shopOwnerPin", ownerPin);
    }

    registerShopUser();
    updateStockAlertBanner();
    alert("Business & Owner settings saved!");
  } else {
    alert("Incorrect PIN.");
  }
}

function downloadBackup() {
  let backupData = {
    businessName: businessName,
    sales: sales,
    debts: debts,
    stocks: stocks,
    expenses: expenses,
    batches: batches,
    templates: templates,
    ownerPin: ownerPin,
    ownerPhone: ownerPhone
  };
  let jsonText = JSON.stringify(backupData, null, 2);
  shareOrDownloadFile("dukabook_backup.json", jsonText, "application/json");
}

function restoreBackup(event) {
  let file = event.target.files[0];
  if (file) {
    let reader = new FileReader();
    reader.onload = function(e) {
      let loaded = JSON.parse(e.target.result);
      businessName = loaded.businessName || businessName;
      sales = loaded.sales || [];
      debts = loaded.debts || [];
      stocks = loaded.stocks || [];
      expenses = loaded.expenses || [];
      batches = loaded.batches || [];
      templates = loaded.templates || templates;
      ownerPin = loaded.ownerPin || "1234";
      ownerPhone = loaded.ownerPhone || "";

      localStorage.setItem("shopBusinessName", businessName);
      localStorage.setItem("shopSales", JSON.stringify(sales));
      localStorage.setItem("shopDebts", JSON.stringify(debts));
      localStorage.setItem("shopStocks", JSON.stringify(stocks));
      localStorage.setItem("shopExpenses", JSON.stringify(expenses));
      localStorage.setItem("shopBatches", JSON.stringify(batches));
      localStorage.setItem("shopBatchTemplates", JSON.stringify(templates));
      localStorage.setItem("shopOwnerPin", ownerPin);
      localStorage.setItem("shopOwnerPhone", ownerPhone);

      applyBusinessBranding();
      document.getElementById("ownerPhoneInput").value = ownerPhone;
      updateSalesScreen();
      updateStockScreen();
      updateBatchScreen();
      updateDebtScreen();
      updateExpenseScreen();
      alert("DukaBook data restored successfully!");
    };
    reader.readAsText(file);
  }
}

if (!localStorage.getItem("shopBusinessName")) {
  let firstTimeName = prompt("Welcome to DukaBook! Enter your Shop or Business Name:");
  if (firstTimeName !== null && firstTimeName.trim() !== "") {
    businessName = firstTimeName.trim();
    localStorage.setItem("shopBusinessName", businessName);
    registerShopUser();
  }
}

applyBusinessBranding();
document.getElementById("ownerPhoneInput").value = ownerPhone;
updateClock();
setInterval(updateClock, 30000);
updateStockScreen();
updateSalesScreen();
updateBatchScreen();
updateDebtScreen();
updateExpenseScreen();
pullFromMySQL();

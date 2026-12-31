
const defaultData = {
  balance: 10000,
  transactions: []
};

let data;

try {
  const saved = localStorage.getItem("payflowData");
  data = saved ? JSON.parse(saved) : structuredClone(defaultData);

  if (
    !data ||
    !Number.isFinite(data.balance) ||
    !Array.isArray(data.transactions)
  ) {
    data = structuredClone(defaultData);
  }
} catch {
  data = structuredClone(defaultData);
}

let currentAction = "send";

const balanceEl = document.getElementById("balance");
const incomeEl = document.getElementById("income");
const expenseEl = document.getElementById("expense");
const listEl = document.getElementById("transactionList");
const emptyEl = document.getElementById("emptyMessage");

const paymentModal = document.getElementById("paymentModal");
const detailsModal = document.getElementById("detailsModal");

function saveData() {
  localStorage.setItem("payflowData", JSON.stringify(data));
}

function money(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  }).format(amount);
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function render() {
  balanceEl.textContent = money(data.balance);

  let income = 0;
  let expense = 0;

  data.transactions.forEach(tx => {
    if (tx.type === "credit") {
      income += tx.amount;
    } else {
      expense += tx.amount;
    }
  });

  incomeEl.textContent = money(income);
  expenseEl.textContent = money(expense);

  const search = document.getElementById("searchInput")
    .value.toLowerCase();

  const category = document.getElementById("categoryFilter").value;

  const filtered = data.transactions.filter(tx => {
    const matchesSearch =
      tx.name.toLowerCase().includes(search) ||
      tx.category.toLowerCase().includes(search);

    const matchesCategory =
      category === "all" || tx.category === category;

    return matchesSearch && matchesCategory;
  });

  listEl.innerHTML = "";

  emptyEl.hidden = filtered.length !== 0;

  filtered.forEach(tx => {
    const div = document.createElement("div");
    div.className = "transaction";

    const icon = tx.type === "credit" ? "↓" : "↗";
    const sign = tx.type === "credit" ? "+" : "-";

    div.innerHTML = `
      <div class="tx-icon">${icon}</div>

      <div class="tx-info">
        <h4>${escapeHTML(tx.name)}</h4>
        <p>${escapeHTML(tx.category)} · ${escapeHTML(tx.date)}</p>
      </div>

      <div class="tx-amount ${tx.type}">
        ${sign}${money(tx.amount)}
      </div>
    `;

    div.addEventListener("click", () => showDetails(tx.id));

    listEl.appendChild(div);
  });
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");

  setTimeout(() => {
    toast.classList.remove("show");
  }, 2500);
}

function openPayment(action) {
  currentAction = action;

  const titles = {
    send: "Send Money",
    receive: "Receive Money",
    recharge: "Mobile Recharge",
    bill: "Pay Bills"
  };

  document.getElementById("modalTitle").textContent = titles[action];

  document.getElementById("recipient").value = "";
  document.getElementById("amount").value = "";
  document.getElementById("note").value = "";

  paymentModal.classList.add("show");
}

function closePayment() {
  paymentModal.classList.remove("show");
}

document.querySelectorAll("[data-action]").forEach(button => {
  button.addEventListener("click", () => {
    openPayment(button.dataset.action);
  });
});

document.getElementById("closeModal")
  .addEventListener("click", closePayment);

document.getElementById("closeDetails")
  .addEventListener("click", () => {
    detailsModal.classList.remove("show");
  });

paymentModal.addEventListener("click", event => {
  if (event.target === paymentModal) closePayment();
});

detailsModal.addEventListener("click", event => {
  if (event.target === detailsModal) {
    detailsModal.classList.remove("show");
  }
});

document.getElementById("paymentForm")
  .addEventListener("submit", event => {
    event.preventDefault();

    const name = document.getElementById("recipient").value.trim();
    const amount = Number(document.getElementById("amount").value);
    const note = document.getElementById("note").value.trim();

    if (!name || !Number.isFinite(amount) || amount <= 0 || amount > 1000000) {
      showToast("Enter valid transaction details.");
      return;
    }

    const isCredit = currentAction === "receive";
    const categoryMap = {
      send: "Transfer",
      receive: "Income",
      recharge: "Recharge",
      bill: "Bills"
    };

    if (!isCredit && amount > data.balance) {
      showToast("Insufficient wallet balance!");
      return;
    }

    if (isCredit) {
      data.balance += amount;
    } else {
      data.balance -= amount;
    }

    const transaction = {
      id: Date.now() + Math.random(),
      name,
      amount,
      note,
      type: isCredit ? "credit" : "debit",
      category: categoryMap[currentAction],
      date: new Date().toLocaleString("en-IN")
    };

    data.transactions.unshift(transaction);

    saveData();
    render();
    closePayment();

    showToast("Demo transaction successful!");
  });

document.getElementById("addMoney")
  .addEventListener("click", () => {
    data.balance += 1000;

    data.transactions.unshift({
      id: Date.now() + Math.random(),
      name: "Demo Wallet Deposit",
      amount: 1000,
      note: "Added demo money",
      type: "credit",
      category: "Income",
      date: new Date().toLocaleString("en-IN")
    });

    saveData();
    render();
    showToast("₹1,000 added to demo wallet!");
  });

function showDetails(id) {
  const tx = data.transactions.find(item => item.id === id);

  if (!tx) return;

  document.getElementById("detailsContent").innerHTML = `
    <p><b>Name:</b> ${escapeHTML(tx.name)}</p>
    <p><b>Amount:</b> ${money(tx.amount)}</p>
    <p><b>Category:</b> ${escapeHTML(tx.category)}</p>
    <p><b>Type:</b> ${escapeHTML(tx.type)}</p>
    <p><b>Date:</b> ${escapeHTML(tx.date)}</p>
    <p><b>Note:</b> ${escapeHTML(tx.note || "No note")}</p>
    <p><b>Status:</b> Successful (Demo)</p>
  `;

  detailsModal.classList.add("show");
}

document.getElementById("searchInput")
  .addEventListener("input", render);

document.getElementById("categoryFilter")
  .addEventListener("change", render);

document.getElementById("resetBtn")
  .addEventListener("click", () => {
    if (!confirm("Reset all PayFlow demo data?")) return;

    data = structuredClone(defaultData);
    saveData();
    render();

    showToast("Demo data reset successfully.");
  });

const themeBtn = document.getElementById("themeBtn");

if (localStorage.getItem("payflowTheme") === "dark") {
  document.body.classList.add("dark");
}

function updateThemeButton() {
  themeBtn.textContent = document.body.classList.contains("dark")
    ? "☀ Light Mode"
    : "☾ Dark Mode";
}

themeBtn.addEventListener("click", () => {
  document.body.classList.toggle("dark");

  const theme = document.body.classList.contains("dark")
    ? "dark"
    : "light";

  localStorage.setItem("payflowTheme", theme);
  updateThemeButton();
});

updateThemeButton();
render();

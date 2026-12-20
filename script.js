// ===================================
// FINTRACK - PERSONAL FINANCE APP
// ===================================


// HTML Elements

const form = document.getElementById("transactionForm");

const descriptionInput = document.getElementById("description");
const amountInput = document.getElementById("amount");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("transactionDate");

const transactionList = document.getElementById("transactionList");

const searchInput = document.getElementById("searchInput");
const filterType = document.getElementById("filterType");
const filterCategory = document.getElementById("filterCategory");

const budgetInput = document.getElementById("budgetInput");
const setBudgetBtn = document.getElementById("setBudgetBtn");

const reportMonth = document.getElementById("reportMonth");

const cancelEditBtn = document.getElementById("cancelEditBtn");


// ===================================
// DATE SETUP
// ===================================

const now = new Date();

function getLocalDate(date = new Date()) {

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function getCurrentMonth() {
    return getLocalDate().slice(0, 7);
}

document.getElementById("currentDate").textContent =
    now.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });

dateInput.value = getLocalDate();
reportMonth.value = getCurrentMonth();


// ===================================
// LOCAL STORAGE
// ===================================

function loadTransactions() {

    try {

        const saved = JSON.parse(
            localStorage.getItem("fintrackTransactions") || "[]"
        );

        if (!Array.isArray(saved)) return [];

        return saved.filter(t =>
            t &&
            typeof t.id === "string" &&
            typeof t.description === "string" &&
            Number.isFinite(Number(t.amount)) &&
            Number(t.amount) > 0 &&
            ["income", "expense"].includes(t.type) &&
            typeof t.category === "string" &&
            /^\d{4}-\d{2}-\d{2}$/.test(t.date)
        );

    } catch {
        return [];
    }

}

let transactions = loadTransactions();

function saveTransactions() {

    localStorage.setItem(
        "fintrackTransactions",
        JSON.stringify(transactions)
    );

}


// ===================================
// CURRENCY FORMAT
// ===================================

function formatCurrency(amount) {

    return Number(amount).toLocaleString("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2
    });

}


// ===================================
// BUDGET STORAGE
// ===================================

let budgets = {};

try {

    const savedBudgets = JSON.parse(
        localStorage.getItem("fintrackBudgets") || "{}"
    );

    if (
        savedBudgets &&
        typeof savedBudgets === "object" &&
        !Array.isArray(savedBudgets)
    ) {
        budgets = savedBudgets;
    }

} catch {
    budgets = {};
}

function saveBudgets() {

    localStorage.setItem(
        "fintrackBudgets",
        JSON.stringify(budgets)
    );

}


// ===================================
// ADD TRANSACTION
// ===================================

let editingId = null;

form.addEventListener("submit", function(event) {

    event.preventDefault();

    const description = descriptionInput.value.trim();
    const amount = Number(amountInput.value);
    const type = typeInput.value;
    const category = categoryInput.value;
    const date = dateInput.value;

    if (
        !description ||
        !Number.isFinite(amount) ||
        amount <= 0 ||
        !date ||
        !["income", "expense"].includes(type)
    ) {

        alert("Please enter valid transaction details.");
        return;

    }

    if (editingId !== null) {

        const transaction = transactions.find(
            t => t.id === editingId
        );

        if (transaction) {

            transaction.description = description;
            transaction.amount = amount;
            transaction.type = type;
            transaction.category = category;
            transaction.date = date;

        }

    } else {

        const transaction = {

            id: crypto.randomUUID
                ? crypto.randomUUID()
                : String(Date.now()) + Math.random(),

            description,
            amount,
            type,
            category,
            date

        };

        transactions.push(transaction);

    }

    saveTransactions();

    resetForm();

    refreshDashboard();

});


// ===================================
// RESET FORM
// ===================================

function resetForm() {

    form.reset();

    dateInput.value = getLocalDate();

    editingId = null;

    document.getElementById("formTitle").textContent =
        "➕ Add Transaction";

    document.getElementById("submitBtn").textContent =
        "Add Transaction";

    cancelEditBtn.hidden = true;

}


// ===================================
// EDIT TRANSACTION
// ===================================

function editTransaction(id) {

    const transaction = transactions.find(
        t => t.id === id
    );

    if (!transaction) return;

    editingId = id;

    descriptionInput.value = transaction.description;
    amountInput.value = transaction.amount;
    typeInput.value = transaction.type;
    categoryInput.value = transaction.category;
    dateInput.value = transaction.date;

    document.getElementById("formTitle").textContent =
        "✏️ Edit Transaction";

    document.getElementById("submitBtn").textContent =
        "Update Transaction";

    cancelEditBtn.hidden = false;

    document.querySelector(".form-panel").scrollIntoView({
        behavior: "smooth"
    });

}

cancelEditBtn.addEventListener("click", resetForm);


// ===================================
// DELETE TRANSACTION
// ===================================

function deleteTransaction(id) {

    if (!confirm("Are you sure you want to delete this transaction?")) {
        return;
    }

    transactions = transactions.filter(
        t => t.id !== id
    );

    if (editingId === id) {
        resetForm();
    }

    saveTransactions();

    refreshDashboard();

}


// ===================================
// DISPLAY TRANSACTIONS
// ===================================

function displayTransactions() {

    transactionList.innerHTML = "";

    const search = searchInput.value.toLowerCase().trim();

    const type = filterType.value;

    const category = filterCategory.value;

    const filtered = transactions.filter(t => {

        const matchesSearch =
            t.description.toLowerCase().includes(search) ||
            t.category.toLowerCase().includes(search);

        const matchesType =
            type === "all" || t.type === type;

        const matchesCategory =
            category === "all" || t.category === category;

        return matchesSearch && matchesType && matchesCategory;

    }).sort((a, b) =>
        b.date.localeCompare(a.date) || b.id.localeCompare(a.id)
    );

    document.getElementById("emptyMessage").style.display =
        filtered.length === 0 ? "block" : "none";

    filtered.forEach(t => {

        const row = document.createElement("tr");

        const cells = [
            t.description,
            t.category,
            new Date(t.date + "T00:00:00").toLocaleDateString("en-IN")
        ];

        cells.forEach(value => {

            const td = document.createElement("td");
            td.textContent = value;
            row.appendChild(td);

        });

        const amountCell = document.createElement("td");

        amountCell.textContent =
            (t.type === "income" ? "+" : "-") +
            formatCurrency(t.amount);

        amountCell.className =
            t.type === "income" ? "income-text" : "expense-text";

        row.appendChild(amountCell);

        const actionCell = document.createElement("td");

        const editButton = document.createElement("button");

        editButton.textContent = "Edit";
        editButton.className = "action-btn edit-btn";

        editButton.addEventListener("click", () => {
            editTransaction(t.id);
        });

        const deleteButton = document.createElement("button");

        deleteButton.textContent = "Delete";
        deleteButton.className = "action-btn delete-btn";

        deleteButton.addEventListener("click", () => {
            deleteTransaction(t.id);
        });

        actionCell.append(editButton, deleteButton);

        row.appendChild(actionCell);

        transactionList.appendChild(row);

    });

}


// ===================================
// TOTAL BALANCE
// ===================================

function updateSummary() {

    let income = 0;
    let expense = 0;

    transactions.forEach(t => {

        if (t.type === "income") {
            income += t.amount;
        } else {
            expense += t.amount;
        }

    });

    const balance = income - expense;

    document.getElementById("totalBalance").textContent =
        formatCurrency(balance);

    document.getElementById("totalIncome").textContent =
        formatCurrency(income);

    document.getElementById("totalExpense").textContent =
        formatCurrency(expense);

}


// ===================================
// MONTHLY REPORT
// ===================================

function getMonthlyData(month) {

    const monthlyTransactions = transactions.filter(
        t => t.date.startsWith(month)
    );

    let income = 0;
    let expense = 0;

    monthlyTransactions.forEach(t => {

        if (t.type === "income") {
            income += t.amount;
        } else {
            expense += t.amount;
        }

    });

    return {
        income,
        expense,
        savings: income - expense,
        transactions: monthlyTransactions
    };

}


function updateMonthlyReport() {

    const month = reportMonth.value || getCurrentMonth();

    const data = getMonthlyData(month);

    document.getElementById("reportIncome").textContent =
        formatCurrency(data.income);

    document.getElementById("reportExpense").textContent =
        formatCurrency(data.expense);

    document.getElementById("reportSavings").textContent =
        formatCurrency(data.savings);

    document.getElementById("monthlySavings").textContent =
        formatCurrency(getMonthlyData(getCurrentMonth()).savings);

}


// ===================================
// BUDGET PLANNER
// ===================================

function updateBudget() {

    const month = getCurrentMonth();

    const budget = Number(budgets[month]) || 0;

    const monthlyData = getMonthlyData(month);

    const spent = monthlyData.expense;

    const remaining = budget - spent;

    document.getElementById("budgetAmount").textContent =
        formatCurrency(budget);

    document.getElementById("budgetSpent").textContent =
        formatCurrency(spent);

    document.getElementById("budgetRemaining").textContent =
        formatCurrency(remaining);

    const percentage = budget > 0
        ? (spent / budget) * 100
        : 0;

    const progress = document.getElementById("budgetProgress");

    progress.style.width = Math.min(percentage, 100) + "%";

    const message = document.getElementById("budgetMessage");

    if (budget === 0) {

        message.textContent =
            "Set a monthly budget to start tracking your spending.";

        progress.style.background = "#20b486";

    } else if (percentage >= 100) {

        message.textContent =
            "⚠️ Budget exceeded! You have spent " +
            percentage.toFixed(1) + "% of your budget.";

        progress.style.background = "#e04444";

    } else if (percentage >= 80) {

        message.textContent =
            "⚠️ Warning! You have used " +
            percentage.toFixed(1) + "% of your budget.";

        progress.style.background = "#ed9b43";

    } else {

        message.textContent =
            "Great! You have used " +
            percentage.toFixed(1) + "% of your monthly budget.";

        progress.style.background = "#20b486";

    }

}


setBudgetBtn.addEventListener("click", function() {

    const amount = Number(budgetInput.value);

    if (!Number.isFinite(amount) || amount <= 0) {

        alert("Please enter a valid budget amount.");
        return;

    }

    budgets[getCurrentMonth()] = amount;

    saveBudgets();

    budgetInput.value = "";

    updateBudget();

    alert("Monthly budget saved successfully!");

});


// ===================================
// CHARTS
// ===================================

let expenseChart = null;
let monthlyChart = null;

function updateCharts() {

    const month = reportMonth.value || getCurrentMonth();

    const data = getMonthlyData(month);

    const categoryTotals = {};

    data.transactions
        .filter(t => t.type === "expense")
        .forEach(t => {

            categoryTotals[t.category] =
                (categoryTotals[t.category] || 0) + t.amount;

        });

    const categoryNames = Object.keys(categoryTotals);
    const categoryValues = Object.values(categoryTotals);

    if (expenseChart) {
        expenseChart.destroy();
    }

    expenseChart = new Chart(
        document.getElementById("expenseChart"),
        {
            type: "doughnut",

            data: {
                labels: categoryNames,

                datasets: [{
                    data: categoryValues,
                    backgroundColor: [
                        "#536dfe",
                        "#20b486",
                        "#ff9f43",
                        "#ee5253",
                        "#9b59b6",
                        "#00a8cc",
                        "#f368e0",
                        "#576574",
                        "#10ac84",
                        "#feca57"
                    ],
                    borderWidth: 2
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: true,

                plugins: {
                    legend: {
                        position: "bottom"
                    }
                }
            }
        }
    );


    // Monthly income vs expenses

    const monthlyLabels = [];
    const incomeData = [];
    const expenseData = [];

    const selectedYear = Number(month.slice(0, 4));

    for (let i = 1; i <= 12; i++) {

        const monthKey =
            `${selectedYear}-${String(i).padStart(2, "0")}`;

        const monthly = getMonthlyData(monthKey);

        monthlyLabels.push(
            new Date(selectedYear, i - 1, 1)
                .toLocaleString("en-IN", { month: "short" })
        );

        incomeData.push(monthly.income);
        expenseData.push(monthly.expense);

    }

    if (monthlyChart) {
        monthlyChart.destroy();
    }

    monthlyChart = new Chart(
        document.getElementById("monthlyChart"),
        {
            type: "bar",

            data: {

                labels: monthlyLabels,

                datasets: [
                    {
                        label: "Income",
                        data: incomeData,
                        backgroundColor: "#20b486"
                    },

                    {
                        label: "Expenses",
                        data: expenseData,
                        backgroundColor: "#ee5253"
                    }
                ]

            },

            options: {
                responsive: true,
                maintainAspectRatio: true,

                scales: {
                    y: {
                        beginAtZero: true
                    }
                }
            }
        }
    );

}


// ===================================
// CSV EXPORT
// ===================================

document.getElementById("exportBtn").addEventListener("click", function() {

    if (transactions.length === 0) {

        alert("No transactions available to export.");
        return;

    }

    const headers = [
        "Description",
        "Category",
        "Type",
        "Amount",
        "Date"
    ];

    const rows = transactions.map(t => [

        t.description,
        t.category,
        t.type,
        t.amount,
        t.date

    ]);

    function escapeCSV(value) {

        return '"' +
            String(value).replace(/"/g, '""') +
            '"';

    }

    const csv = [
        headers,
        ...rows
    ].map(row =>
        row.map(escapeCSV).join(",")
    ).join("\r\n");

    const blob = new Blob(
        ["\uFEFF" + csv],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = "FinTrack-Transactions.csv";

    link.click();

    URL.revokeObjectURL(url);

});


// ===================================
// DARK MODE
// ===================================

const themeToggle = document.getElementById("themeToggle");

let darkMode = localStorage.getItem("fintrackTheme") === "dark";

function applyTheme() {

    document.body.classList.toggle("dark", darkMode);

    themeToggle.textContent =
        darkMode ? "☀️ Light Mode" : "🌙 Dark Mode";

}

themeToggle.addEventListener("click", function() {

    darkMode = !darkMode;

    localStorage.setItem(
        "fintrackTheme",
        darkMode ? "dark" : "light"
    );

    applyTheme();

});


// ===================================
// SEARCH AND FILTER
// ===================================

searchInput.addEventListener("input", displayTransactions);

filterType.addEventListener("change", displayTransactions);

filterCategory.addEventListener("change", displayTransactions);


// ===================================
// MONTH CHANGE
// ===================================

reportMonth.addEventListener("change", function() {

    updateMonthlyReport();
    updateCharts();

});


// ===================================
// REFRESH DASHBOARD
// ===================================

function refreshDashboard() {

    displayTransactions();

    updateSummary();

    updateMonthlyReport();

    updateBudget();

    updateCharts();

}


// ===================================
// INITIALIZE APPLICATION
// ===================================

applyTheme();

refreshDashboard();

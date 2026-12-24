function isDarkMode() {
  return localStorage.getItem("theme") === "dark";
}

if (isDarkMode()) {
  document.documentElement.classList.add("dark");
}

function toggleTheme() {
  if (isDarkMode()) {
    localStorage.setItem("theme", "light");
    document.documentElement.classList.remove("dark");
  } else {
    localStorage.setItem("theme", "dark");
    document.documentElement.classList.add("dark");
  }

  showThemeButton();
}

function showThemeButton() {
  let button = document.getElementById("theme-button");

  if (button === null) {
    return;
  }

  if (isDarkMode()) {
    button.textContent = "Light mode";
  } else {
    button.textContent = "Dark mode";
  }
}

let SUPABASE_URL = "https://qzvfmbnzgeufeivtimcv.supabase.co";
let SUPABASE_KEY = "sb_publishable_Y-_cVm3vfmdPKCtDATaKGQ_w9dYuYcy";

let db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

function usernameToEmail(username) {
  return username.toLowerCase() + "@budgetacademy.app";
}

function isGoodUsername(username) {
  if (username.length < 3 || username.length > 20) {
    return false;
  }

  let allowed = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_";
  for (let i = 0; i < username.length; i++) {
    if (!allowed.includes(username[i])) {
      return false;
    }
  }
  return true;
}

let passwordRules = [
  ["At least 8 characters", /.{8,}/],
  ["One uppercase letter", /[A-Z]/],
  ["One lowercase letter", /[a-z]/],
  ["One number", /[0-9]/],
  ["One special character like ! @ # $ %", /[^A-Za-z0-9]/]
];

function passwordProblem(password) {
  for (let i = 0; i < passwordRules.length; i++) {
    if (!passwordRules[i][1].test(password)) {
      return "Your password needs: " + passwordRules[i][0].toLowerCase() + ".";
    }
  }
  return "";
}

function showPasswordRules(inputId, listId) {
  let password = document.getElementById(inputId).value;
  let html = "";
  for (let i = 0; i < passwordRules.length; i++) {
    let met = passwordRules[i][1].test(password);
    if (met) {
      html += "<li class='rule-met'>" + passwordRules[i][0] + "</li>";
    } else {
      html += "<li>" + passwordRules[i][0] + "</li>";
    }
  }
  document.getElementById(listId).innerHTML = html;
}

function startFresh() {
  let theme = localStorage.getItem("theme");
  localStorage.clear();
  if (theme !== null) {
    localStorage.setItem("theme", theme);
  }
}

async function saveToCloud() {
  if (localStorage.getItem("mode") !== "account") {
    return;
  }

  let data = {};
  for (let i = 0; i < localStorage.length; i++) {
    let key = localStorage.key(i);

    if (key !== "theme" && key !== "cloudSaved" && !key.startsWith("sb-")) {
      data[key] = localStorage.getItem(key);
    }
  }

  let text = JSON.stringify(data);
  if (text === localStorage.getItem("cloudSaved")) {
    return;
  }

  let result = await db.auth.getSession();
  let session = result.data.session;
  if (session === null) {
    return;
  }

  let saved = await db.from("user_data").upsert({
    id: session.user.id,
    username: localStorage.getItem("name"),
    data: data,
    updated_at: new Date()
  });

  if (saved.error === null) {
    localStorage.setItem("cloudSaved", text);
  } else {
    console.log("Couldn't save to the cloud: " + saved.error.message);
  }
}

async function loadFromCloud(userId) {
  let result = await db.from("user_data").select("data").eq("id", userId);

  if (result.error !== null || result.data.length === 0) {
    return;
  }

  let data = result.data[0].data;
  for (let key in data) {
    localStorage.setItem(key, data[key]);
  }
}

let userName = localStorage.getItem("name");
let mode = localStorage.getItem("mode");

let lessonsDone = Number(localStorage.getItem("lessonsDone"));

let unitsPassed = Number(localStorage.getItem("unitsPassed"));

let finalPassed = localStorage.getItem("finalPassed") === "yes";

let xp = Number(localStorage.getItem("xp"));

function showProfile() {
  document.getElementById("profile-name").textContent = userName;
  document.getElementById("avatar").textContent = userName.charAt(0).toUpperCase();
}

function openLesson(lessonNumber) {
  localStorage.setItem("openLesson", lessonNumber);
  window.location.href = "lesson.html";
}

function openExam(examType, number) {
  localStorage.setItem("examType", examType);
  localStorage.setItem("examNumber", number);
  window.location.href = "exam.html";
}

function bestScore(examType, number) {
  let saved = localStorage.getItem("best-" + examType + "-" + number);
  if (saved === null) {
    return -1;
  }
  return Number(saved);
}

function isQuizUnlocked(lessonNumber) {
  if (lessonNumber <= lessonsDone) {
    return true;
  }
  return localStorage.getItem("read-lesson-" + lessonNumber) === "yes";
}

function isUnitExamUnlocked(unitNumber) {
  return lessonsDone >= lessonsThroughUnit(unitNumber) && unitsPassed >= unitNumber - 1;
}

function isFinalUnlocked() {
  return unitsPassed === units.length;
}

function lessonsThroughUnit(unitNumber) {
  let count = 0;
  for (let i = 0; i < lessons.length; i++) {
    if (lessons[i].unit <= unitNumber) {
      count = count + 1;
    }
  }
  return count;
}

function getSkillLevel() {
  if (finalPassed) {
    return "Money Master";
  }
  if (unitsPassed === 0) {
    return "Beginner";
  }

  return units[unitsPassed - 1].level;
}

async function logOut() {
  await saveToCloud();
  await db.auth.signOut();
  startFresh();
  window.location.href = "index.html";
}

function messageHTML(name, text) {
  return '<div class="message">' +
    '<p class="message-name">' + name + '</p>' +
    '<p class="message-text">' + text + '</p>' +
  '</div>';
}

function answerButton(index, onclickName, text) {
  return '<button class="answer" id="choice-' + index + '" onclick="' + onclickName + '(' + index + ')">' +
    '<span class="answer-letter">' + "ABCDEF".charAt(index) + '</span>' + text + '</button>';
}

function envelopeLook(left, planned, filling) {
  let percent = 0;
  if (planned > 0 && left > 0) {
    percent = Math.min(100, Math.round(left / planned * 100));
  }

  let leftText = formatMoney(left);
  let ofText = "left of " + formatMoney(planned);
  if (left < 0) {
    leftText = formatMoney(-left);
    ofText = "over your " + formatMoney(planned);
  }

  if (filling) {
    ofText = "saved of " + formatMoney(planned);
  }

  return { percent: percent, leftText: leftText, ofText: ofText };
}

function envelopeHTML(name, left, planned, filling) {
  let look = envelopeLook(left, planned, filling);

  return '<div class="envelope" style="--left: ' + look.percent + ';">' +
      '<div class="envelope-cash"></div>' +
      '<div class="envelope-words">' +
        '<p class="envelope-name">' + name + '</p>' +
        '<p class="envelope-left">' + look.leftText + '</p>' +
        '<p class="envelope-of">' + look.ofText + '</p>' +
      '</div>' +
    '</div>';
}

function updateEnvelope(envelope, left, planned) {
  let look = envelopeLook(left, planned);

  envelope.style.setProperty("--left", look.percent);
  envelope.querySelector(".envelope-left").textContent = look.leftText;
  envelope.querySelector(".envelope-of").textContent = look.ofText;
}

function formatMoney(cents) {
  let dollars = cents / 100;
  return dollars.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

function centsToText(cents) {
  return (cents / 100).toFixed(2);
}

function toCents(text) {
  let number = Number(text);

  if (text === "" || isNaN(number) || number < 0) {
    return -1;
  }

  return Math.round(number * 100);
}

function loadList(name) {
  let text = localStorage.getItem(name);
  if (text === null) {
    return [];
  }
  return JSON.parse(text);
}

function saveList(name, list) {
  localStorage.setItem(name, JSON.stringify(list));
}

function findById(list, id) {
  for (let i = 0; i < list.length; i++) {
    if (list[i].id === id) {
      return list[i];
    }
  }
  return null;
}

function removeById(list, id) {
  let newList = [];
  for (let i = 0; i < list.length; i++) {
    if (list[i].id !== id) {
      newList.push(list[i]);
    }
  }
  return newList;
}

function newId() {
  return Date.now();
}

let moneyError = "Type a money amount like 250 or 99.50 (no letters, no minus sign).";

const categories = [
  { name: "Housing", kind: "need", percent: 25 },
  { name: "Groceries", kind: "need", percent: 10 },
  { name: "Transportation", kind: "need", percent: 7 },
  { name: "Utilities", kind: "need", percent: 5 },
  { name: "Health", kind: "need", percent: 3 },
  { name: "Eating Out", kind: "want", percent: 10 },
  { name: "Fun", kind: "want", percent: 10 },
  { name: "Shopping", kind: "want", percent: 7 },
  { name: "Other", kind: "want", percent: 3 }
];

function categoryKind(name) {
  for (let i = 0; i < categories.length; i++) {
    if (categories[i].name === name) {
      return categories[i].kind;
    }
  }
  return "want";
}

function categoryOptionsHTML(selected) {
  let html = "";
  for (let i = 0; i < categories.length; i++) {
    let name = categories[i].name;
    if (name === selected) {
      html = html + '<option selected>' + name + '</option>';
    } else {
      html = html + '<option>' + name + '</option>';
    }
  }
  return html;
}

function cardTypeName(type) {
  if (type === "checking") {
    return "Checking";
  }
  if (type === "savings") {
    return "Savings";
  }
  if (type === "credit") {
    return "Credit card";
  }
  return "Cash";
}

function cardOptionsHTML(selectedId, types) {
  let cards = loadList("cards");
  let html = "";
  for (let i = 0; i < cards.length; i++) {
    if (types !== undefined && !types.includes(cards[i].type)) {
      continue;
    }
    let selected = "";
    if (cards[i].id === selectedId) {
      selected = " selected";
    }
    html = html + '<option value="' + cards[i].id + '"' + selected + '>' + cards[i].nickname + '</option>';
  }
  return html;
}

function spendFromCard(cardId, cents) {
  let cards = loadList("cards");
  let card = findById(cards, cardId);
  if (card === null) {
    return;
  }

  if (card.type === "credit") {
    card.balance = card.balance + cents;
  } else {
    card.balance = card.balance - cents;
  }
  saveList("cards", cards);
}

function totalMoney(cards) {
  let total = 0;
  for (let i = 0; i < cards.length; i++) {
    if (cards[i].type === "credit") {
      total = total - cards[i].balance;
    } else {
      total = total + cards[i].balance;
    }
  }
  return total;
}

function todayText() {
  return dateToText(new Date());
}

function dateToText(date) {
  let month = date.getMonth() + 1;
  let day = date.getDate();
  if (month < 10) {
    month = "0" + month;
  }
  if (day < 10) {
    day = "0" + day;
  }
  return date.getFullYear() + "-" + month + "-" + day;
}

function dateFromText(text) {
  let parts = text.split("-");
  return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
}

function daysUntil(text) {
  let today = dateFromText(todayText());
  let date = dateFromText(text);
  let oneDay = 24 * 60 * 60 * 1000;
  return Math.round((date - today) / oneDay);
}

function dueText(days) {
  if (days < -1) {
    return (-days) + " days late";
  }
  if (days === -1) {
    return "1 day late";
  }
  if (days === 0) {
    return "Today";
  }
  if (days === 1) {
    return "Tomorrow";
  }
  return "In " + days + " days";
}

function dueHTML(days) {
  if (days < 0) {
    return '<span class="late">' + dueText(days) + '</span>';
  }
  return '<span class="grey">' + dueText(days) + '</span>';
}

function prettyDate(text) {
  return dateFromText(text).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function addDays(text, days) {
  let date = dateFromText(text);
  date.setDate(date.getDate() + days);
  return dateToText(date);
}

function twoDigits(number) {
  if (number < 10) {
    return "0" + number;
  }
  return "" + number;
}

function currentMonth() {
  return todayText().substring(0, 7);
}

function isInMonth(text, month) {
  return text.substring(0, 7) === month;
}

function isThisMonth(text) {
  return isInMonth(text, currentMonth());
}

function lastDayOfMonth(month) {
  let parts = month.split("-");
  return new Date(Number(parts[0]), Number(parts[1]), 0).getDate();
}

function monthEnd(month) {
  return month + "-" + twoDigits(lastDayOfMonth(month));
}

function moveMonth(month, change) {
  let parts = month.split("-");
  let date = new Date(Number(parts[0]), Number(parts[1]) - 1 + change, 1);
  return dateToText(date).substring(0, 7);
}

function monthName(month) {
  return dateFromText(month + "-01").toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

function addMonths(text, months, wantedDay) {
  let parts = text.split("-");
  let day = wantedDay;
  if (day === undefined) {
    day = Number(parts[2]);
  }

  let month = moveMonth(parts[0] + "-" + parts[1], months);
  return month + "-" + twoDigits(Math.min(day, lastDayOfMonth(month)));
}

function loadBudget() {
  let text = localStorage.getItem("budget");
  if (text === null) {
    let limits = [];
    for (let i = 0; i < categories.length; i++) {
      limits.push(0);
    }
    return { income: 0, limits: limits };
  }
  return JSON.parse(text);
}

function saveBudget(budget) {
  localStorage.setItem("budget", JSON.stringify(budget));
}

function purchasesInMonth(month) {
  let purchases = loadList("purchases");
  let list = [];
  for (let i = 0; i < purchases.length; i++) {
    if (isInMonth(purchases[i].date, month)) {
      list.push(purchases[i]);
    }
  }
  return list;
}

function spentInMonth(month, categoryName) {
  let list = purchasesInMonth(month);
  let total = 0;
  for (let i = 0; i < list.length; i++) {
    if (categoryName === undefined || list[i].category === categoryName) {
      total = total + list[i].amount;
    }
  }
  return total;
}

function spentThisMonth(categoryName) {
  return spentInMonth(currentMonth(), categoryName);
}

function billsLeftThisMonth() {
  let unpaid = unpaidBillsSorted();
  let lastDay = monthEnd(currentMonth());
  let total = 0;
  for (let i = 0; i < unpaid.length; i++) {
    if (unpaid[i].dueDate <= lastDay) {
      total = total + unpaid[i].amount;
    }
  }
  return total;
}

function goalMoneyInMonth(month) {
  let deposits = loadList("deposits");
  let total = 0;
  for (let i = 0; i < deposits.length; i++) {
    if (isInMonth(deposits[i].date, month)) {
      total = total + deposits[i].amount;
    }
  }
  return total;
}

function safeToSpend() {
  let income = loadBudget().income;
  let spent = spentThisMonth();
  let bills = billsLeftThisMonth();
  let goals = goalMoneyInMonth(currentMonth());
  return { income: income, spent: spent, bills: bills, goals: goals, safe: income - spent - bills - goals };
}

function unpaidBillsSorted() {
  let bills = loadList("bills");
  let unpaid = [];
  for (let i = 0; i < bills.length; i++) {
    if (bills[i].paid !== true) {
      unpaid.push(bills[i]);
    }
  }

  unpaid.sort(function (a, b) {
    if (a.dueDate < b.dueDate) {
      return -1;
    }
    if (a.dueDate > b.dueDate) {
      return 1;
    }
    return 0;
  });
  return unpaid;
}

let moneyKeys = ["cards", "bills", "purchases", "goals", "deposits", "paychecks", "budget"];

function overdrawWarning(cardId, cents) {
  let card = findById(loadList("cards"), cardId);
  if (card === null) {
    return "";
  }

  if (card.type === "credit") {
    if (card.limit > 0 && card.balance + cents > card.limit) {
      return card.nickname + " would go over its " + formatMoney(card.limit) + " limit.";
    }
    return "";
  }

  if (card.balance - cents < 0) {
    return card.nickname + " would drop to " + formatMoney(card.balance - cents) + ".";
  }
  return "";
}

function okToSpend(cardId, cents) {
  let warning = overdrawWarning(cardId, cents);
  return warning === "" || confirm(warning + " Do you want to go ahead anyway?");
}

function negativeAccounts() {
  let cards = loadList("cards");
  let list = [];
  for (let i = 0; i < cards.length; i++) {
    if (cards[i].type !== "credit" && cards[i].balance < 0) {
      list.push(cards[i]);
    }
  }
  return list;
}

function negativeAccountsHTML() {
  let list = negativeAccounts();
  if (list.length === 0) {
    return "";
  }

  let names = [];
  for (let i = 0; i < list.length; i++) {
    names.push(list[i].nickname + " (" + formatMoney(list[i].balance) + ")");
  }
  return '<p class="warning">Below zero: ' + names.join(", ") + '. Move money in or log a paycheck.</p>';
}

function addPaycheck(cardId, cents) {
  let card = findById(loadList("cards"), cardId);
  spendFromCard(cardId, -cents);

  let paychecks = loadList("paychecks");
  paychecks.push({ id: newId(), amount: cents, cardId: cardId, date: todayText() });
  saveList("paychecks", paychecks);
}

function moveMoney(fromId, toId, cents) {
  spendFromCard(fromId, cents);
  spendFromCard(toId, -cents);
}

function recordPurchase(purchase) {
  purchase.id = newId();
  let purchases = loadList("purchases");
  purchases.push(purchase);
  saveList("purchases", purchases);
  spendFromCard(purchase.cardId, purchase.amount);
}

function billNextDate(bill) {
  if (bill.repeat === "monthly") {
    return addMonths(bill.dueDate, 1, bill.day);
  }
  return addDays(bill.dueDate, 7);
}

function billPreviousDate(bill) {
  if (bill.repeat === "monthly") {
    return addMonths(bill.dueDate, -1, bill.day);
  }
  return addDays(bill.dueDate, -7);
}

function payBillWith(billId, cardId) {
  let bills = loadList("bills");
  let bill = findById(bills, billId);

  recordPurchase({ name: bill.name, amount: bill.amount, category: bill.category, cardId: cardId,
    date: todayText(), kind: categoryKind(bill.category), billId: bill.id });

  if (bill.repeat === "once") {
    bill.paid = true;
  } else {
    bill.dueDate = billNextDate(bill);
  }
  saveList("bills", bills);
}

function deletePurchase(id) {
  let purchases = loadList("purchases");
  let purchase = findById(purchases, id);

  spendFromCard(purchase.cardId, -purchase.amount);
  saveList("purchases", removeById(purchases, id));

  if (purchase.billId !== undefined) {
    let bills = loadList("bills");
    let bill = findById(bills, purchase.billId);
    if (bill !== null) {
      if (bill.repeat === "once") {
        bill.paid = false;
      } else {
        bill.dueDate = billPreviousDate(bill);
      }
      saveList("bills", bills);
    }
  }
}

function addToGoal(goalId, cardId, cents) {
  let goals = loadList("goals");
  let goal = findById(goals, goalId);
  goal.saved = goal.saved + cents;
  saveList("goals", goals);
  spendFromCard(cardId, cents);

  let deposits = loadList("deposits");
  deposits.push({ id: newId(), goalId: goalId, amount: cents, cardId: cardId, date: todayText() });
  saveList("deposits", deposits);
}

function deleteGoal(goalId) {
  let deposits = loadList("deposits");
  let kept = [];
  for (let i = 0; i < deposits.length; i++) {
    if (deposits[i].goalId === goalId) {
      spendFromCard(deposits[i].cardId, -deposits[i].amount);
    } else {
      kept.push(deposits[i]);
    }
  }
  saveList("deposits", kept);
  saveList("goals", removeById(loadList("goals"), goalId));
}

function snapshotMoney() {
  let copy = {};
  for (let i = 0; i < moneyKeys.length; i++) {
    copy[moneyKeys[i]] = localStorage.getItem(moneyKeys[i]);
  }
  return copy;
}

function restoreMoney(copy) {
  for (let i = 0; i < moneyKeys.length; i++) {
    let key = moneyKeys[i];
    if (copy[key] === null) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, copy[key]);
    }
  }
}

let undoTimer = null;

function showUndo(message, before, refresh) {
  let old = document.getElementById("undo-bar");
  if (old !== null) {
    old.remove();
  }
  clearTimeout(undoTimer);

  let bar = document.createElement("div");
  bar.id = "undo-bar";
  bar.className = "undo-bar";
  bar.innerHTML = '<span>' + message + '</span> <button class="second" id="undo-button">Undo</button>';
  document.body.appendChild(bar);

  document.getElementById("undo-button").onclick = function () {
    restoreMoney(before);
    bar.remove();
    refresh();
  };
  undoTimer = setTimeout(function () {
    bar.remove();
  }, 8000);
}

function lessonIndexByTitle(title) {
  for (let i = 0; i < lessons.length; i++) {
    if (lessons[i].title === title) {
      return i;
    }
  }
  return 0;
}

function nextTip() {
  let late = unpaidBillsSorted();
  if (late.length > 0 && daysUntil(late[0].dueDate) < 0) {
    return { text: late[0].name + " is late. Late bills can add fees.", lesson: "Bills and Due Dates" };
  }

  let budget = loadBudget();
  for (let i = 0; i < categories.length; i++) {
    if (budget.limits[i] > 0 && spentThisMonth(categories[i].name) > budget.limits[i]) {
      return { text: "You are over your " + categories[i].name + " limit.", lesson: "Making Your First Budget" };
    }
  }

  let cards = loadList("cards");
  for (let i = 0; i < cards.length; i++) {
    if (cards[i].type === "credit" && cards[i].limit > 0 && cards[i].balance * 100 / cards[i].limit > 30) {
      return { text: cards[i].nickname + " is using more than 30% of its limit.", lesson: "Credit Scores" };
    }
  }
  return null;
}

function tipHTML() {
  let tip = nextTip();
  if (tip === null) {
    return "";
  }
  return '<p class="tip">' + tip.text + ' <button class="second" onclick="openLesson(' + lessonIndexByTitle(tip.lesson) + ')">Read: ' + tip.lesson + '</button></p>';
}

function monthSummary(month) {
  let list = purchasesInMonth(month);
  if (list.length === 0) {
    return null;
  }

  let total = spentInMonth(month);
  let biggest = categories[0].name;
  let biggestAmount = -1;
  for (let i = 0; i < categories.length; i++) {
    let amount = spentInMonth(month, categories[i].name);
    if (amount > biggestAmount) {
      biggest = categories[i].name;
      biggestAmount = amount;
    }
  }

  let budget = loadBudget();
  let hasLimit = false;
  let overLimit = false;
  for (let i = 0; i < categories.length; i++) {
    if (budget.limits[i] > 0) {
      hasLimit = true;
      if (spentInMonth(month, categories[i].name) > budget.limits[i]) {
        overLimit = true;
      }
    }
  }

  let good = "You logged " + list.length + " purchases. Tracking is how budgeting starts.";
  if (hasLimit && !overLimit) {
    good = "You stayed under every limit.";
  } else if (budget.income > 0 && total <= budget.income) {
    good = "You spent less than you made.";
  }

  return { total: total, biggest: biggest, biggestAmount: biggestAmount, good: good };
}

function summaryHTML(month) {
  let summary = monthSummary(month);
  if (summary === null) {
    return "";
  }
  return '<div class="panel summary">' +
    '<p>You spent <strong>' + formatMoney(summary.total) + '</strong> in ' + monthName(month) + '.</p>' +
    '<p>Your biggest category was ' + summary.biggest + ' at ' + formatMoney(summary.biggestAmount) + '.</p>' +
    '<p>' + summary.good + '</p>' +
  '</div>';
}

function daysAgoThisMonth(days) {
  let date = addDays(todayText(), -days);
  if (!isThisMonth(date)) {
    date = todayText().substring(0, 8) + "01";
  }
  return date;
}

function dayInThisMonth(plusDays) {
  let date = addDays(todayText(), plusDays);
  let last = monthEnd(currentMonth());
  if (date > last) {
    return last;
  }
  return date;
}

function resetMoneyData() {
  for (let i = 0; i < moneyKeys.length; i++) {
    localStorage.removeItem(moneyKeys[i]);
  }
  localStorage.removeItem("exampleLoaded");
}

function loadExample() {
  let today = todayText();

  saveList("cards", [
    { id: 1, nickname: "Everyday Checking", type: "checking", balance: 142050, limit: 0 },
    { id: 2, nickname: "Savings", type: "savings", balance: 265000, limit: 0 },
    { id: 3, nickname: "Student Credit Card", type: "credit", balance: 38000, limit: 100000 }
  ]);

  saveList("bills", [
    { id: 11, name: "Internet", amount: 5000, dueDate: addDays(today, -1), repeat: "monthly", category: "Utilities", paid: false },
    { id: 12, name: "Streaming", amount: 1500, dueDate: dayInThisMonth(1), repeat: "monthly", category: "Fun", paid: false },
    { id: 13, name: "Phone", amount: 4000, dueDate: dayInThisMonth(3), repeat: "monthly", category: "Utilities", paid: false },
    { id: 14, name: "Rent", amount: 80000, dueDate: dayInThisMonth(6), repeat: "monthly", category: "Housing", paid: false },
    { id: 15, name: "Car insurance", amount: 12000, dueDate: addMonths(today, 1), repeat: "monthly", category: "Transportation", paid: false }
  ]);

  let budget = { income: 250000, limits: [] };
  for (let i = 0; i < categories.length; i++) {
    budget.limits.push(Math.round(budget.income * categories[i].percent / 100));
  }
  saveBudget(budget);

  saveList("purchases", [
    { id: 21, amount: 8640, category: "Groceries", name: "Groceries at Kroger", cardId: 1, date: daysAgoThisMonth(2), kind: "need" },
    { id: 22, amount: 4500, category: "Transportation", name: "Gas before work", cardId: 3, date: daysAgoThisMonth(4), kind: "need" },
    { id: 23, amount: 2450, category: "Eating Out", name: "Tacos with Sam", cardId: 3, date: daysAgoThisMonth(1), kind: "want" },
    { id: 24, amount: 1800, category: "Fun", name: "Movie night", cardId: 1, date: daysAgoThisMonth(6), kind: "want" },
    { id: 25, amount: 6000, category: "Shopping", name: "Sneakers for gym class", cardId: 3, date: daysAgoThisMonth(8), kind: "want" },
    { id: 26, amount: 7215, category: "Groceries", name: "Snacks for the week", cardId: 1, date: daysAgoThisMonth(9), kind: "need" }
  ]);

  saveList("goals", [
    { id: 31, name: "Emergency Fund", target: 100000, saved: 65000, targetDate: addMonths(today, 4) },
    { id: 32, name: "New Laptop", target: 90000, saved: 30000, targetDate: addMonths(today, 6) }
  ]);

  saveList("deposits", []);
  saveList("paychecks", []);
  localStorage.setItem("exampleLoaded", "yes");
}

function csvCell(value) {
  return '"' + String(value).replace(/"/g, '""') + '"';
}

function cardName(cardId) {
  let card = findById(loadList("cards"), cardId);
  if (card === null) {
    return "deleted account";
  }
  return card.nickname;
}

function downloadMyData() {
  let rows = ["Type,Date,Name,Category,Amount,Account"];

  let purchases = loadList("purchases");
  for (let i = 0; i < purchases.length; i++) {
    let p = purchases[i];
    let name = p.name;
    if (!name) {
      name = p.category;
    }
    rows.push(["Purchase", p.date, name, p.category, centsToText(p.amount), cardName(p.cardId)].map(csvCell).join(","));
  }

  let deposits = loadList("deposits");
  for (let i = 0; i < deposits.length; i++) {
    let d = deposits[i];
    let goal = findById(loadList("goals"), d.goalId);
    let name = "Goal";
    if (goal !== null) {
      name = goal.name;
    }
    rows.push(["Goal deposit", d.date, name, "", centsToText(d.amount), cardName(d.cardId)].map(csvCell).join(","));
  }

  let paychecks = loadList("paychecks");
  for (let i = 0; i < paychecks.length; i++) {
    let p = paychecks[i];
    rows.push(["Paycheck", p.date, "Paycheck", "", centsToText(p.amount), cardName(p.cardId)].map(csvCell).join(","));
  }

  let blob = new Blob([rows.join("\n")], { type: "text/csv" });
  let link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "budget-academy-data.csv";
  link.click();
}

const calculators = [
  {
    kind: "paycheck",
    title: "Paycheck After Taxes",
    inputs: [
      { label: "Pay before taxes ($)", value: "1000" }
    ]
  },
  {
    kind: "hourly",
    title: "Hourly Pay",
    inputs: [
      { label: "Pay per hour ($)", value: "15" },
      { label: "Hours each week", value: "20" }
    ]
  },
  {
    kind: "budget",
    title: "50/30/20 Budget",
    inputs: [
      { label: "Monthly income ($)", value: "1000" }
    ]
  },
  {
    kind: "goal",
    title: "Savings Goal",
    inputs: [
      { label: "Price of your goal ($)", value: "600" },
      { label: "Saved each week ($)", value: "20" }
    ]
  },
  {
    kind: "emergency",
    title: "Emergency Fund",
    inputs: [
      { label: "Your monthly expenses ($)", value: "800" }
    ]
  },
  {
    kind: "credit",
    title: "Credit Card Payoff",
    inputs: [
      { label: "Card balance ($)", value: "1000" },
      { label: "Interest rate, APR (%)", value: "24" },
      { label: "Paid each month ($)", value: "50" }
    ]
  },
  {
    kind: "compound",
    title: "Compound Interest",
    inputs: [
      { label: "Added each month ($)", value: "100" },
      { label: "Years", value: "40" },
      { label: "Yearly growth (%)", value: "7" }
    ]
  },
  {
    kind: "car",
    title: "Car Loan",
    inputs: [
      { label: "Car price ($)", value: "20000" },
      { label: "Down payment ($)", value: "2000" },
      { label: "Interest rate (%)", value: "7" },
      { label: "Years", value: "5" }
    ]
  },
  {
    kind: "mortgage",
    title: "Mortgage",
    inputs: [
      { label: "Home price ($)", value: "250000" },
      { label: "Down payment ($)", value: "25000" },
      { label: "Interest rate (%)", value: "6.5" },
      { label: "Years", value: "30" }
    ]
  }
];

function findCalculator(kind) {
  for (let i = 0; i < calculators.length; i++) {
    if (calculators[i].kind === kind) {
      return calculators[i];
    }
  }
}

function calculatorHTML(kind, values) {
  let calc = findCalculator(kind);
  let html = '<div class="calc-inputs">';

  for (let i = 0; i < calc.inputs.length; i++) {
    let id = "calc-" + kind + "-" + i;

    let value = calc.inputs[i].value;
    if (values !== undefined) {
      value = values[i];
    }

    html = html +
      '<div class="calc-input">' +
        '<label for="' + id + '">' + calc.inputs[i].label + '</label>' +
        '<input type="text" id="' + id + '" value="' + value + '">' +
      '</div>';
  }

  html = html + '</div>' +
    '<button class="button" onclick="calculate(\'' + kind + '\')">Calculate</button>' +
    '<p class="feedback feedback-wrong" id="calc-' + kind + '-error"></p>' +
    '<div id="calc-' + kind + '-results"></div>';

  return html;
}

function readMoney(kind, i) {
  return toCents(document.getElementById("calc-" + kind + "-" + i).value);
}

function readNumber(kind, i) {
  let text = document.getElementById("calc-" + kind + "-" + i).value;
  let number = Number(text);

  if (text === "" || isNaN(number) || number < 0) {
    return -1;
  }
  return number;
}

function showCalcError(kind, message) {
  document.getElementById("calc-" + kind + "-error").textContent = message;
}

function answer(bigText, text) {
  return '<div class="calc-answer">' +
    '<p class="calc-big">' + bigText + '</p>' +
    '<p class="calc-text">' + text + '</p>' +
  '</div>';
}

function calculate(kind) {
  showCalcError(kind, "");
  let html = "";

  if (kind === "budget") {
    html = budgetResults();
  } else if (kind === "goal") {
    html = goalResults();
  } else if (kind === "emergency") {
    html = emergencyResults();
  } else if (kind === "compound") {
    html = compoundResults();
  } else if (kind === "credit") {
    html = creditResults();
  } else if (kind === "paycheck") {
    html = paycheckResults();
  } else if (kind === "mortgage") {
    html = mortgageResults();
  } else if (kind === "hourly") {
    html = hourlyResults();
  } else if (kind === "car") {
    html = carResults();
  }

  document.getElementById("calc-" + kind + "-results").innerHTML = html;
}

function budgetResults() {
  let income = readMoney("budget", 0);

  if (income <= 0) {
    showCalcError("budget", "Type an income bigger than 0, like 1000 or 850.50");
    return "";
  }

  let needs = Math.round(income * 0.5);
  let wants = Math.round(income * 0.3);
  let savings = income - needs - wants;

  return answer(formatMoney(savings) + " to save", "Spend about " + formatMoney(needs) + " on needs and " + formatMoney(wants) +
    " on wants, and save " + formatMoney(savings) + ".");
}

function weeksToSave(price, weekly) {
  return Math.ceil(price / weekly);
}

function savePerWeek(amountLeft, weeks) {
  return Math.ceil(amountLeft / weeks);
}

function goalResults() {
  let price = readMoney("goal", 0);
  let weekly = readMoney("goal", 1);

  if (price <= 0 || weekly <= 0) {
    showCalcError("goal", "Type amounts bigger than 0 in both boxes");
    return "";
  }

  let weeks = weeksToSave(price, weekly);

  let date = new Date();
  date.setDate(date.getDate() + weeks * 7);
  let dateText = date.toLocaleDateString("en-US", { month: "short", year: "numeric" });

  return answer(weeks + " weeks", "Saving " + formatMoney(weekly) + " a week, you'll have " + formatMoney(price) +
    " in " + weeks + " weeks, around " + dateText + ".");
}

function emergencyResults() {
  let monthly = readMoney("emergency", 0);

  if (monthly <= 0) {
    showCalcError("emergency", "Type your monthly expenses, like 800");
    return "";
  }

  return answer(formatMoney(monthly * 3), "Start with " + formatMoney(50000) + ". After that, aim for " + formatMoney(monthly * 3) +
    " (3 months of expenses), and later " + formatMoney(monthly * 6) + " (6 months).");
}

function compoundResults() {
  let monthly = readMoney("compound", 0);
  let years = readNumber("compound", 1);
  let rate = readNumber("compound", 2);

  if (monthly <= 0 || years <= 0 || years > 60 || rate < 0 || rate > 30) {
    showCalcError("compound", "Use an amount bigger than 0, 1 to 60 years, and a growth rate from 0 to 30%");
    return "";
  }

  let months = Math.round(years * 12);
  let monthlyRate = rate / 100 / 12;
  let balance = 0;

  for (let m = 0; m < months; m++) {
    balance = balance + monthly;
    balance = Math.round(balance * (1 + monthlyRate));
  }

  let putIn = monthly * months;
  let growth = balance - putIn;

  return answer(formatMoney(balance), "After " + years + " years you'd have " + formatMoney(balance) + ". You put in " +
    formatMoney(putIn) + ", and " + formatMoney(growth) + " came from growth.");
}

function creditResults() {
  let balance = readMoney("credit", 0);
  let apr = readNumber("credit", 1);
  let payment = readMoney("credit", 2);

  if (balance <= 0 || apr < 0 || apr > 100 || payment <= 0) {
    showCalcError("credit", "Use a balance bigger than 0, an APR from 0 to 100%, and a payment bigger than 0");
    return "";
  }

  let firstInterest = Math.round(balance * apr / 100 / 12);
  if (payment <= firstInterest) {
    showCalcError("credit", "That payment is too small. The interest grows faster than you pay it, so the debt would never go away.");
    return "";
  }

  let startBalance = balance;
  let months = 0;
  let totalInterest = 0;

  while (balance > 0) {
    let interest = Math.round(balance * apr / 100 / 12);
    totalInterest = totalInterest + interest;
    balance = balance + interest - payment;
    months = months + 1;
  }

  return answer(months + " months", "It would take " + months + " months to pay off. You'd pay " + formatMoney(totalInterest) +
    " in interest, so " + formatMoney(startBalance + totalInterest) + " in all.");
}

function paycheckResults() {
  let pay = readMoney("paycheck", 0);

  if (pay <= 0) {
    showCalcError("paycheck", "Type your pay before taxes, like 1000");
    return "";
  }

  let federal = Math.round(pay * 0.10);
  let socialSecurity = Math.round(pay * 0.062);
  let medicare = Math.round(pay * 0.0145);
  let state = Math.round(pay * 0.04);

  let taxes = federal + socialSecurity + medicare + state;
  let takeHome = pay - taxes;
  let percentKept = Math.round((takeHome / pay) * 100);

  return answer(formatMoney(takeHome), "You'd take home about " + formatMoney(takeHome) + " of your " + formatMoney(pay) +
    ". About " + formatMoney(taxes) + " goes to taxes, so you keep " + percentKept + "%.");
}

function mortgageResults() {
  let price = readMoney("mortgage", 0);
  let down = readMoney("mortgage", 1);
  let rate = readNumber("mortgage", 2);
  let years = readNumber("mortgage", 3);

  if (price <= 0 || down < 0 || down >= price) {
    showCalcError("mortgage", "Type a home price, and a down payment that's smaller than the price.");
    return "";
  }
  if (rate < 0 || rate > 20 || years < 1 || years > 40) {
    showCalcError("mortgage", "Use an interest rate from 0 to 20%, and 1 to 40 years.");
    return "";
  }

  let loan = price - down;
  let payment = mortgagePayment(loan, rate, years);
  let months = Math.round(years * 12);
  let totalInterest = payment * months - loan;

  return answer(formatMoney(payment) + " a month", "You'd pay about " + formatMoney(payment) + " a month. You borrow " + formatMoney(loan) +
    " and pay " + formatMoney(totalInterest) + " in interest over the whole loan.");
}

function hourlyResults() {
  let hourly = readMoney("hourly", 0);
  let hours = readNumber("hourly", 1);

  if (hourly <= 0) {
    showCalcError("hourly", "Type your pay per hour, like 15 or 12.50");
    return "";
  }
  if (hours <= 0 || hours > 80) {
    showCalcError("hourly", "Type the hours you work each week, from 1 to 80.");
    return "";
  }

  let weekly = Math.round(hourly * hours);
  let yearly = weekly * 52;
  let monthly = Math.round(yearly / 12);

  return answer(formatMoney(weekly) + " a week", "That's about " + formatMoney(weekly) + " a week, " + formatMoney(monthly) +
    " a month, and " + formatMoney(yearly) + " a year before taxes.");
}

function carResults() {
  let price = readMoney("car", 0);
  let down = readMoney("car", 1);
  let rate = readNumber("car", 2);
  let years = readNumber("car", 3);

  if (price <= 0 || down < 0 || down >= price) {
    showCalcError("car", "Type a car price, and a down payment that's smaller than the price.");
    return "";
  }
  if (rate < 0 || rate > 30 || years < 1 || years > 8) {
    showCalcError("car", "Use an interest rate from 0 to 30%, and 1 to 8 years.");
    return "";
  }

  let loan = price - down;
  let payment = mortgagePayment(loan, rate, years);
  let totalInterest = payment * Math.round(years * 12) - loan;

  return answer(formatMoney(payment) + " a month", "You'd pay about " + formatMoney(payment) + " a month. You borrow " + formatMoney(loan) +
    " and pay " + formatMoney(totalInterest) + " in interest over the whole loan.");
}

function mortgagePayment(loan, rate, years) {
  let months = Math.round(years * 12);
  let r = rate / 100 / 12;

  if (r === 0) {
    return Math.round(loan / months);
  }

  return Math.round(loan * r / (1 - Math.pow(1 + r, -months)));
}

function buildSidebar() {
  let money = [["overview", "Overview"], ["accounts", "Accounts"], ["bills", "Bills"], ["budget", "Budget"], ["goals", "Goals"], ["calculators", "Calculators"]];
  let learn = [["lessons", "Lessons"], ["practice", "Practice Month"], ["spending-test", "Spending Test"]];
  let menu = document.body.dataset.menu;
  let active = document.body.dataset.page;
  let links = money;
  if (menu === "learn") {
    links = learn;
  }

  let html = '<nav class="sidebar"><div class="brand"><img src="logo.png" alt="">Budget Academy</div>';
  html += '<div class="section-switch"><a href="overview.html"' + (menu === "money" ? ' class="active"' : "") + '>My Money</a>';
  html += '<a href="lessons.html"' + (menu === "learn" ? ' class="active"' : "") + '>Learn Mode</a></div>';

  html += '<div class="menu">';
  for (let i = 0; i < links.length; i++) {
    let activeClass = "";
    if (links[i][0] === active) {
      activeClass = " active";
    }
    html += '<a class="menu-link' + activeClass + '" href="' + links[i][0] + '.html">' + links[i][1] + "</a>";
  }
  html += '</div>';

  let settingsClass = "";
  if (active === "settings") {
    settingsClass = " active";
  }
  html += '<div class="sidebar-bottom"><a class="menu-link' + settingsClass + '" href="settings.html">Settings</a>';
  html += '<div class="user-row"><span class="avatar" id="avatar"></span><span class="user-name" id="profile-name"></span>';
  html += '<button class="second" onclick="logOut()">Log out</button></div></div></nav>';

  document.body.insertAdjacentHTML("afterbegin", html);
}

if (document.body.className === "app") {
  if (userName === null) {
    window.location.href = "index.html";
  }

  buildSidebar();
  showProfile();
  showThemeButton();

  if (mode === "test") {
    document.querySelector(".content").insertAdjacentHTML("afterbegin",
      '<p class="test-note">Test mode: nothing is saved. <a href="index.html">Sign up</a> to keep your progress.</p>');
  }

  if (mode === "account") {
    saveToCloud();
    setInterval(saveToCloud, 5000);
  }
}

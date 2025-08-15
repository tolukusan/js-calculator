// Get the display and all buttons
const display = document.getElementById("display");
const buttons = document.querySelectorAll(".buttons button");

// Your existing input validation function
function restrictInput(currentInput, newChar) {
  const states = {
    start: ["number", "(", "negative"],
    number: ["number", "operator", ")", "."],
    operator: ["number", "(", "negative"],
    negative: ["number", "("],
    "(": ["number", "(", "negative", ")"],
    ")": ["operator", "(", ")"],
    ".": ["number"],
  };

  function getTokenType(char) {
    if (/[0-9]/.test(char)) return "number";
    if (/[+\-*/]/.test(char)) return "operator";
    if (char === "(") return "(";
    if (char === ")") return ")";
    if (char === ".") return ".";
    return null;
  }

  let currentState = "start";
  if (display.value.length > 0) {
    const lastChar = display.value[display.value.length - 1];
    currentState = getTokenType(lastChar);
    if (
      lastChar === "-" &&
      ["start", "operator", "("].includes(
        getTokenType(display.value[display.value.length - 2] || null)
      )
    ) {
      currentState = "negative";
    }
  }

  let newType = getTokenType(newChar);
  if (newChar === "-" && ["start", "operator", "("].includes(currentState)) {
    newType = "negative";
  }

  if (!newType || !states[currentState].includes(newType)) {
    return false;
  }
  return true;
}

// Reusable functions for calculator actions
function appendChar(char) {
  if (restrictInput(display.value, char)) {
    display.value += char;
  }
}

function calculate() {
  // Your future parsing and evaluation logic will go here
  console.log("Time to calculate:", display.value);
}

function clearDisplay() {
  display.value = "";
}

function deleteLast() {
  display.value = display.value.slice(0, -1);
}

// Bind button clicks to the reusable functions
buttons.forEach((button) => {
  button.addEventListener("click", () => {
    const char = button.textContent;
    const buttonType = button.getAttribute("data-type");

    switch (buttonType) {
      case "number":
      case "operator":
      case "decimal":
      case "parenthesis":
        appendChar(char);
        break;
      case "clear":
        clearDisplay();
        break;
      case "equals":
        calculate();
        break;
      case "delete":
        deleteLast();
        break;
    }
  });
});

// Bind keyboard events to the reusable functions
document.addEventListener("keydown", (event) => {
  const key = event.key;

  // Prevent the default browser action for the keys we're handling
  if (
    /[0-9+\-*/().]/.test(key) ||
    key === "Enter" ||
    key === "Backspace" ||
    key === "Escape"
  ) {
    event.preventDefault();
  }
  if (/[0-9]/.test(key) || /[+\-*/().]/.test(key)) {
    appendChar(key);
  } else if (key === "Enter" || key === "=") {
    calculate();
  } else if (key === "Backspace") {
    deleteLast();
  } else if (key.toLowerCase() === "c" || key === "Escape") {
    clearDisplay();
  }
});

function tokenise(expression) {
  expression = expression.replace(/\s+/g, ""); // remove all spaces

  const tokens = [];
  let numberBuffer = "";

  for (let i = 0; i < expression.length; i++) {
    const char = expression[i];

    if (/\d|\./.test(char)) {
      // If the character is a digit or decimal, add it to the number buffer
      numberBuffer += char;
    } else if (/[+\-*/()]/.test(char)) {
      // Check for negative numbers (unary minus)
      if (char === "-") {
        const prevChar = expression[i - 1];
        // Check if the minus is at the start, or follows an operator or open bracket
        if (i === 0 || /[+\-*/(]/.test(prevChar)) {
          numberBuffer += char;
          continue; // Continue the loop to append the next digit to the buffer
        }
      }

      // Push any buffered number before the operator
      if (numberBuffer) {
        tokens.push(numberBuffer);
        numberBuffer = "";
      }
      tokens.push(char);
    } else if (char.trim() === "") {
      // Ignore spaces
      continue;
    } else {
      throw new Error(`Unexpected character: ${char}`);
    }
  }

  // Push any remaining number at the end
  if (numberBuffer) {
    tokens.push(numberBuffer);
  }
  console.log("output of tokenise function: ", tokens);
  return tokens;
}

function calculate() {
  const expression = display.value;
  try {
    const tokens = tokenise(expression);
    console.log("Input of calculate function:", tokens);
    // Next step is to evaluate these tokens
    const rpnTokens = toRPN(tokens);
    console.log(rpnTokens);
    const result = evaluateRPN(rpnTokens);
    display.value = result;
  } catch (error) {
    console.error("Tokenisation error:", error.message);
    // You might want to display this error to the user
  }
}

function toRPN(tokens) {
  const outputQueue = [];
  const operatorStack = [];
  const precedence = { "+": 1, "-": 1, "*": 2, "/": 2 };
  const isOperator = (token) => ["+", "-", "*", "/"].includes(token);

  for (const token of tokens) {
    if (!isNaN(token)) {
      // Number → straight to output
      outputQueue.push(token);
    } else if (isOperator(token)) {
      // Pop operators with higher or equal precedence
      while (
        operatorStack.length &&
        isOperator(operatorStack[operatorStack.length - 1]) &&
        precedence[operatorStack[operatorStack.length - 1]] >= precedence[token]
      ) {
        outputQueue.push(operatorStack.pop());
      }
      operatorStack.push(token);
    } else if (token === "(") {
      operatorStack.push(token);
    } else if (token === ")") {
      while (
        operatorStack.length &&
        operatorStack[operatorStack.length - 1] !== "("
      ) {
        outputQueue.push(operatorStack.pop());
      }
      operatorStack.pop(); // Remove '('
    }
  }

  // Pop remaining operators
  while (operatorStack.length) {
    outputQueue.push(operatorStack.pop());
  }

  return outputQueue;
}

function evaluateRPN(rpnTokens) {
  const stack = [];

  for (const token of rpnTokens) {
    if (!isNaN(token)) {
      // If the token is a number, push it onto the stack
      stack.push(parseFloat(token));
    } else {
      // If the token is an operator, pop two operands
      const operand2 = stack.pop();
      const operand1 = stack.pop();

      switch (token) {
        case "+":
          stack.push(operand1 + operand2);
          break;
        case "-":
          stack.push(operand1 - operand2);
          break;
        case "*":
          stack.push(operand1 * operand2);
          break;
        case "/":
          // Handle division by zero
          if (operand2 === 0) {
            throw new Error("Division by zero is not allowed.");
          }
          stack.push(operand1 / operand2);
          break;
      }
    }
  }

  // The final result is the single remaining item on the stack
  return stack[0];
}

document.addEventListener("DOMContentLoaded", function () {
  // Function to hide target divs
  function hideTargetDivs() {
    const classNamesToHide = [
      "accountAuthentication__login__env_switch_container",
      "MuiFormControl-root",
      "accountAuthentication__login__forgot_button_container"
    ];

    classNamesToHide.forEach(className => {
      document.querySelectorAll(`div.${className}`).forEach(div => {
        div.style.display = "none";
      });
    });
  }

  // Function to add class to target buttons
  function updateButtons() {
    document.querySelectorAll("button.MuiButtonBase-root").forEach(button => {
      if (!button.classList.contains("action")) {
        button.classList.add("action");
      }
    });
  }

  // Initial hide and update on page load
  hideTargetDivs();
  updateButtons();

  // Run the functions every 1 second
  setInterval(() => {
    hideTargetDivs();
    updateButtons();
  }, 1000);
});

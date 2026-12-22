async function hostSession(action, password) {
  const response = await fetch("/host", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, password }),
  });
  const data = await response.json();
  if (data.error) throw Error(data.error);
  return data.signedIn;
}
async function hostLogin() {
  if (await hostSession("status")) return true;
  return new Promise((resolve) => {
    const popup = document.createElement("dialog");
    popup.setAttribute("aria-label", "Host login");
    popup.innerHTML =
      '<div class="kicker">MerryPost</div><h2>Host login</h2><form id="hostLogin"><label>Host password<input name="password" type="password" autocomplete="current-password" maxlength="256" autofocus required></label><div role="alert"></div><button class="primary">Sign in</button><button type="button">Cancel</button></form>';
    document.body.append(popup);
    const form = popup.querySelector("form");
    popup.querySelector("[type=button]").onclick = () => popup.close();
    popup.onclose = () => {
      popup.remove();
      resolve(popup.returnValue === "ok");
    };
    form.onsubmit = async (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      const button = form.querySelector(".primary");
      button.disabled = true;
      try {
        await hostSession("login", form.elements.password.value);
        popup.close("ok");
      } catch (err) {
        form.querySelector("[role=alert]").textContent = err.message;
        form.elements.password.select();
      } finally {
        button.disabled = false;
      }
    };
    popup.showModal();
  });
}

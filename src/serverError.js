//the reason to show for a failed request. The server sends short plain-text
//reasons (eg: "That username is taken"); anything else, such as Express's
//HTML "Cannot PUT /profile" page, becomes a readable sentence instead.
export const readServerError = async (
  response,
  fallback = "Something went wrong. Please try again."
) => {
  let text = "";
  try {
    text = (await response.text()).trim();
  } catch (error) {
    text = "";
  }
  if (response.status === 404) {
    return "This isn't available yet. Please try again later.";
  }
  if (text === "" || text.startsWith("<") || text.length > 200) {
    return response.status >= 500
      ? "The server ran into a problem. Please try again."
      : fallback;
  }
  return text;
};

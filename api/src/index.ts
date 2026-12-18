// Azure Functions v4 entrypoint — registers all HTTP routes
import "./functions/intake";
import "./functions/oauthStatus";
import "./functions/oauthQuickbooks";
import "./functions/oauthMicrosoft";
import "./functions/oauthOnedrive";
import "./functions/oauthDisconnect";

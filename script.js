let prompt = document.querySelector("#prompt");
let submitbtn = document.querySelector("#submit");
let chatContainer = document.querySelector(".chat-container");

let imagebtn = document.querySelector("#image");
let image = document.querySelector("#image img");
let imageinput = document.querySelector("#imageInput");

const Api_Url =
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.6-flash:generateContent";

const API_KEY = "";

let user = {
    message: null,
    file: {
        mime_type: null,
        data: null
    }
};

async function generateResponse(aiChatBox) {
    const text = aiChatBox.querySelector(".ai-chat-area");

    const requestOption = {
        method: "POST",

        headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": API_KEY
        },

        body: JSON.stringify({
            contents: [
                {
                    parts: [
                        {
                            text: user.message
                        },

                        ...(user.file.data
                            ? [
                                {
                                    inline_data: {
                                        mime_type: user.file.mime_type,
                                        data: user.file.data
                                    }
                                }
                            ]
                            : [])
                    ]
                }
            ]
        })
    };

    try {
        const response = await fetch(Api_Url, requestOption);
        const data = await response.json();

        if (!response.ok) {
            console.error("Gemini API Error:", data);

            text.innerHTML = `
                <strong>❌ API Error</strong><br>
                ${escapeHTML(data.error?.message || "Request failed.")}
            `;

            return;
        }

        const apiResponse =
            data?.candidates?.[0]?.content?.parts?.[0]?.text;

        if (!apiResponse) {
            text.innerHTML = "❌ No response was received from the AI.";
            return;
        }

        if (typeof marked !== "undefined") {
            text.innerHTML = marked.parse(apiResponse);
        } else {
            text.textContent = apiResponse;
        }

    } catch (error) {
        console.error("Connection Error:", error);

        text.innerHTML =
            "❌ Unable to connect to Gemini. Please check your API key and internet connection.";

    } finally {
        chatContainer.scrollTo({
            top: chatContainer.scrollHeight,
            behavior: "smooth"
        });

        image.src = "img.svg";
        image.classList.remove("choose");

        user.file = {
            mime_type: null,
            data: null
        };

        imageinput.value = "";
    }
}

function createChatBox(html, classes) {
    const div = document.createElement("div");

    div.innerHTML = html;
    div.classList.add(classes);

    return div;
}

function handlechatResponse(userMessage) {
    userMessage = userMessage.trim();

    if (!userMessage && !user.file.data) {
        return;
    }

    user.message = userMessage || "Please analyze this image.";

    const userHTML = `
        <img
            src="user.png"
            alt="User"
            id="userImage"
            width="50"
            height="50"
        >

        <div class="user-chat-area">
            ${escapeHTML(user.message)}

            ${
                user.file.data
                    ? `
                        <img
                            src="data:${user.file.mime_type};base64,${user.file.data}"
                            class="chooseimg"
                            alt="Uploaded image"
                        >
                    `
                    : ""
            }
        </div>
    `;

    const userChatBox =
        createChatBox(userHTML, "user-chat-box");

    chatContainer.appendChild(userChatBox);

    prompt.value = "";

    chatContainer.scrollTo({
        top: chatContainer.scrollHeight,
        behavior: "smooth"
    });

    setTimeout(() => {
        const aiHTML = `
            <img
                src="ai.png"
                alt="AI Assistant"
                id="aiImage"
                width="50"
                height="50"
            >

            <div class="ai-chat-area">
                <img
                    src="loading.webp"
                    alt="Loading"
                    class="load"
                    width="50"
                >
            </div>
        `;

        const aiChatBox =
            createChatBox(aiHTML, "ai-chat-box");

        chatContainer.appendChild(aiChatBox);

        generateResponse(aiChatBox);
    }, 500);
}

function escapeHTML(text) {
    const div = document.createElement("div");

    div.textContent = text;

    return div.innerHTML;
}

prompt.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
        e.preventDefault();
        handlechatResponse(prompt.value);
    }
});

submitbtn.addEventListener("click", () => {
    handlechatResponse(prompt.value);
});

imageinput.addEventListener("change", () => {
    const file = imageinput.files[0];

    if (!file) {
        return;
    }

    if (!file.type.startsWith("image/")) {
        alert("Please select an image file.");
        return;
    }

    const reader = new FileReader();

    reader.onload = (e) => {
        const base64string =
            e.target.result.split(",")[1];

        user.file = {
            mime_type: file.type,
            data: base64string
        };

        image.src =
            `data:${user.file.mime_type};base64,${user.file.data}`;

        image.classList.add("choose");
    };

    reader.readAsDataURL(file);
});

imagebtn.addEventListener("click", () => {
    imageinput.click();
});
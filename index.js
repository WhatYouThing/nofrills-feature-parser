const baseUrl = "https://raw.githubusercontent.com/WhatYouThing/NoFrills/refs/heads/main";

async function getFeatures() {
    const req = await fetch(`${baseUrl}/src/main/java/nofrills/hud/clickgui/ClickGui.java`, {
        method: "GET"
    });
    const body = await req.body.text();
    const features = new Map();
    let category = "";
    for (const line of body.split("\n")) {
        if (line.trim().startsWith("new Category(")) {
            category = line.substring(line.indexOf("\"") + 1, line.lastIndexOf("\""));
            continue;
        }
        if (line.trim().startsWith("new Module(")) {
            const name = line.substring(line.indexOf("\"") + 1, line.indexOf("\"", line.indexOf("\"") + 1));
            const start = line.indexOf(",", line.indexOf(",") + 1);
            const description = line.substring(line.indexOf("\"", start) + 1, line.lastIndexOf("\"")).split("\\n").shift();
            if (!features.has(category)) {
                features.set(category, new Map());
            }
            features.get(category).set(name, description);
        }
    }
    return features;
}

async function getCommands() {
    const req = await fetch(`${baseUrl}/src/main/java/nofrills/commands/NoFrillsCommand.java`, {
        method: "GET"
    });
    const body = await req.body.text();
    const commands = new Map();
    for (const line of body.split("\n")) {
        if (line.trim().startsWith("new ModCommand(")) {
            const name = line.substring(line.indexOf("\"") + 1, line.indexOf("\"", line.indexOf("\"") + 1));
            const start = line.indexOf(",");
            const description = line.substring(line.indexOf("\"", start) + 1, line.lastIndexOf("\", "));
            commands.set(name, description);
        }
    }
    return commands;
}

async function getHudElements() {
    const req = await fetch(`${baseUrl}/src/main/java/nofrills/hud/HudManager.java`, {
        method: "GET"
    });
    const body = await req.body.text();
    const lines = body.split("\n");
    const names = new Set();
    const elements = new Map();
    for (const line of lines) {
        if (line.trim().startsWith("public static final ")) {
            const name = line.trim().replace("public static final ", "").split(" ").shift();
            if (name == "List<HudElement>") {
                for (const innerLine of lines.slice(lines.indexOf(line), lines.findIndex((v) => v.trim() == ");"))) {
                    if (innerLine.trim().startsWith("new ")) {
                        names.add(innerLine.replace("new ", "").replace("()", "").replace(",", "").trim());
                    }
                }
                break;
            } else {
                names.add(name);
            }
        }
    }
    for (const name of names) {
        const elementReq = await fetch(`${baseUrl}/src/main/java/nofrills/hud/elements/${name}.java`, {
            method: "GET"
        });
        const elementBody = await elementReq.body.text();
        const descLine = elementBody.split("\n").find(elementLine => elementLine.includes("setDesc(\""));
        if (descLine) {
            const description = descLine.substring(descLine.indexOf("\"") + 1, descLine.lastIndexOf("\"")).split("\\n").shift();
            elements.set(name, description);
        } else {
            elements.set(name, "");
        }
    }
    return elements;
}

let output = "<details>\n<summary>Click to expand feature list</summary>";

const features = await getFeatures();
const commands = await getCommands();
const elements = await getHudElements();

features.forEach((value, key) => {
    output += `\n\n- **${key}**\n`;
    value.forEach((value2, key2) => {
        output += `\n    - **${key2}**: ${value2.replaceAll("\\\"", "\"")}`;
    });
});

output += "\n\n</details>\n\n<details>\n<summary>Click to expand command list</summary>\n\n- **Mod Commands** (accessed under `/nofrills`, or `/nf` for short)";

commands.forEach((value, key) => {
    output += `\n    - **${key}**: ${value}`;
});

output += "\n- **Other Commands** (not under `/nofrills`)\n    - **/yeet**: Instantly closes Minecraft.\n\n</details>";

output += "\n\n<details>\n<summary>Click to expand HUD element list</summary>\n";

elements.forEach((value, key) => {
    if (value) {
        output += `\n - **${key}**: ${value}`;
    } else {
        output += `\n - **${key}**`;
    }
});

output += "\n\n</details>";

await Bun.write(`${__dirname}/lists.txt`, output);
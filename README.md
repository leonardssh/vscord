<div align="center">

[<img width="256" alt="VSCord Logo" src="https://raw.githubusercontent.com/leonardssh/vscord/main/assets/icon.png" />][vsmp-link]

<br />

[![Open VSX Version][shield-ovsx-version]][ovsx-link]
[![Open VSX Downloads][shield-ovsx-downloads]][ovsx-link]
[![Open VSX Rating][shield-ovsx-rating]][ovsx-link]

[![Continuous Integration][shield-workflows-ci]][github-workflows-ci]
[![Gitter Support Chat][shield-gitter-support]][gitter-vscord-support]

[![Continuous Delivery][shield-workflows-cd]][github-workflows-cd]

</div>

<br />

# VSCord

Highly customizable [Discord Rich Presence](https://discord.com/rich-presence) extension for [Visual Studio Code](https://code.visualstudio.com/)

> Remember to 🌟 this GitHub if you 💖 it.

## Disclaimer

This extension does not work with snapstore / flatpak version of VSCode, please use the official version from the VSCode website!

## 📌 Features

- Shows what you're working on!
- Switch between 5 IDE names (`Code`, `Visual Studio Code`, `VSCodium`, `Antigravity` and `Cursor`) or a custom one if you wish!
- Packed with 50+ extension settings!
- Tons of variable to use!
- Support for over 130+ of the most popular languages!
- Support custom images (using HTTP link)
- Support custom button link!
- Support flatpak / snapstore version of Discord!
- Detect when you are Debugging!
- Detect when you are using the [Insiders build](https://code.visualstudio.com/insiders/)!
- Detect when you are Idling!
- Detect when you are in a notebook or the terminal!
- Privacy mode that hides file, workspace, git and terminal info!
- Other extensions can add their own variables and activities!

## 👀 Preview

![1](https://i.imgur.com/LaB4TqM.png)
![2](https://i.imgur.com/yTFIFiK.png)
![3](https://i.imgur.com/5OOkKUW.png)

## 📥 Installation

Launch VS Code Quick Open (Ctrl+P), paste the following command, and press enter.

```
ext install LeonardSSH.vscord
```

**OR**

Use the **[Extension Marketplace](https://code.visualstudio.com/docs/editor/extension-gallery)**

![a4](https://i.imgur.com/qMzox38.gif)

## ⚙️ Configuration

Everything vscord shows is a template. Put a variable in braces, `{workspace}`, and it gets swapped for its value. Add a fallback after a pipe, `{workspace|no workspace}`, and you get that text whenever the value is empty. So `In {workspace|no workspace}` turns into `In vscord`, or `In no workspace` when no folder is open.

If you typo a variable name, vscord leaves it as written instead of blanking it, which makes mistakes easy to spot. For literal braces, write `\{` and `\}`.

Each activity has its own templates under `vscord.activities.*`. Editing a file uses `vscord.activities.editing`, debugging uses `vscord.activities.debugging`, and so on.

You can override them per language. Only the fields you set change, and everything else falls through to your normal settings:

```json
"[markdown]": {
    "vscord.activities.editing": { "state": "Writing {file_name}{file_extension}" }
}
```

In a multi-root workspace, each folder's `.vscode/settings.json` can set its own templates for the files inside it.

### Commands

| Command                                              | What it does                                                                      |
| ---------------------------------------------------- | --------------------------------------------------------------------------------- |
| `VSCord: Enable Discord presence`                    | Turns vscord on.                                                                  |
| `VSCord: Disable Discord presence`                   | Turns vscord off until you turn it back on or restart VS Code.                    |
| `VSCord: Enable Discord presence in this workspace`  | Turns vscord on for this workspace only.                                          |
| `VSCord: Disable Discord presence in this workspace` | Turns vscord off for this workspace only.                                         |
| `VSCord: Reconnect to Discord`                       | Connects again. Handy if you opened Discord after VS Code.                        |
| `VSCord: Disconnect from Discord`                    | Drops the connection until you reconnect.                                         |
| `VSCord: Enable privacy mode`                        | Hides whatever's listed in `vscord.privacy.hide`.                                 |
| `VSCord: Disable privacy mode`                       | Shows it again.                                                                   |
| `VSCord: Start idling`                               | Shows the idle activity until you stop it.                                        |
| `VSCord: Stop idling`                                | Goes back to showing what you're doing.                                           |
| `VSCord: Show modules`                               | Lists every module with its activities and variables. Pick a variable to copy it. |
| `VSCord: Migrate v5 settings`                        | Runs the v5 settings migration again.                                             |

### Icons

Icons load from `vscord.images.baseUrl`. If you don't like one of them, you can swap just that one by adding its name and your image's URL to `vscord.images.icons`, for example `"ts": "https://raw.githubusercontent.com/<user>/<repo>/main/ts.png"`. Every other icon keeps coming from vscord. Want an icon for a file type vscord doesn't know yet? [ADDING_LANGUAGE.md](ADDING_LANGUAGE.md) covers that.

### Buttons

You get up to two buttons in `vscord.buttons`, plus a separate pair in `vscord.idleButtons` for when you're idle. The Settings editor shows both as a table of labels and URLs, and both take variables.

If a button's URL renders empty, vscord leaves that button out. That's how the git button disappears when you're not in a repository. To get rid of the default View Repository button, clear its URL.

Privacy mode and ignored workspaces don't hide buttons. They hide the variables inside them instead.

Activities added by other extensions can bring their own buttons, and those go first. You can change or remove them with `buttons` in `vscord.customActivities`.

Discord doesn't show buttons for yourself, only for others. Ask a friend or use a second account to check them.

The two text lines can be links as well. Set `detailsUrl` or `stateUrl` on an activity, for example `"detailsUrl": "{git_url}"` in `vscord.activities.editing`.

### Activity type

Discord normally says you're **Playing** Visual Studio Code. `vscord.app.activityType` changes that word to Listening, Watching or Competing.

`vscord.app.statusDisplay` controls the short status people see next to your name in the member list. It can show the app name, which is the default, or the first or second line of your presence.

### Variables

#### Editor

| Variable         | Value                                                                                       |
| ---------------- | ------------------------------------------------------------------------------------------- |
| `{app_name}`     | The editor's name, for example `Visual Studio Code`.                                        |
| `{app_id}`       | The editor's icon name, `vscode` or `vscodium-insiders` say.                                |
| `{icons_url}`    | Where vscord's icons are hosted, from `vscord.images.baseUrl`.                              |
| `{remote}`       | What the window is connected to, such as `WSL`, `SSH` or `Dev Container`. Empty when local. |
| `{preview_name}` | Title of the preview tab, for example `logo.png` or `Preview README.md`.                    |

#### Workspace

| Variable                 | Value                                                                            |
| ------------------------ | -------------------------------------------------------------------------------- |
| `{workspace}`            | Name of the open workspace.                                                      |
| `{workspace_folder}`     | The workspace folder the current file is in. With no file open, the only folder. |
| `{workspace_and_folder}` | Workspace and folder together, for example `vscord - src`.                       |
| `{ignored_text}`         | The text from `vscord.ignore.workspacesText` for the current folder.             |

#### File

| Variable                  | Value                                                                                                 |
| ------------------------- | ----------------------------------------------------------------------------------------------------- |
| `{file_name}`             | Name of the current file, without the extension.                                                      |
| `{file_extension}`        | The extension on its own, for example `.ts`.                                                          |
| `{file_size}`             | Size of the file, formatted using the `vscord.file.size` settings.                                    |
| `{folder_and_file}`       | The file and its folder, for example `src/index.ts`.                                                  |
| `{relative_file_path}`    | Path of the file from the workspace folder.                                                           |
| `{directory_name}`        | The folder the file is in.                                                                            |
| `{parent_directory_name}` | The folder above `{directory_name}`.                                                                  |
| `{full_directory_name}`   | Path of the file's folder, starting at the workspace folder.                                          |
| `{line_count}`            | How many lines the file has.                                                                          |
| `{current_line}`          | The line your cursor is on.                                                                           |
| `{current_column}`        | The column your cursor is on.                                                                         |
| `{symbol}`                | The function, method or class your cursor is in. Only works if a language extension provides symbols. |

#### Language

| Variable   | Value                                                                     |
| ---------- | ------------------------------------------------------------------------- |
| `{lang}`   | Language of the file in lower case, for example `ts`. Also the icon name. |
| `{Lang}`   | The same in title case, `Ts`.                                             |
| `{LANG}`   | The same in upper case, `TS`.                                             |
| `{a_lang}` | `{lang}` with `a` or `an` in front.                                       |
| `{a_Lang}` | `{Lang}` with `a` or `an` in front.                                       |
| `{a_LANG}` | `{LANG}` with `a` or `an` in front.                                       |

#### Git

| Variable         | Value                                                                                                       |
| ---------------- | ----------------------------------------------------------------------------------------------------------- |
| `{git_owner}`    | Who owns the repository on the git host.                                                                    |
| `{git_repo}`     | The repository name. Without a remote it's the folder name, and worktrees use the main repository's folder. |
| `{git_branch}`   | The branch you have checked out.                                                                            |
| `{git_protocol}` | Protocol of the remote, `ssh` or `https`.                                                                   |
| `{git_resource}` | Host name of the remote, for example `github.com`.                                                          |
| `{git_host}`     | The git host, for example `github.com`.                                                                     |
| `{git_port}`     | Port of the remote, if there is one.                                                                        |
| `{git_href}`     | The remote URL exactly as the repository has it.                                                            |
| `{git_url}`      | The remote turned into an https URL.                                                                        |

#### Problems

| Variable                    | Value                                                            |
| --------------------------- | ---------------------------------------------------------------- |
| `{problems}`                | `vscord.problems.text` if there are problems, empty if not.      |
| `{problems_count}`          | Problems with a severity listed in `vscord.problems.severities`. |
| `{problems_pluralize}`      | `problem` or `problems`, to match `{problems_count}`.            |
| `{problems_count_errors}`   | Number of errors.                                                |
| `{problems_count_warnings}` | Number of warnings.                                              |
| `{problems_count_infos}`    | Number of infos.                                                 |
| `{problems_count_hints}`    | Number of hints.                                                 |

#### Debugging

| Variable          | Value                                                    |
| ----------------- | -------------------------------------------------------- |
| `{debug_session}` | Name of the running debug session, say `Launch Program`. |

#### Notebooks

| Variable                   | Value                                                      |
| -------------------------- | ---------------------------------------------------------- |
| `{notebook_cell_index}`    | Which cell is selected, counting from 1.                   |
| `{notebook_cell_count}`    | How many cells the notebook has.                           |
| `{notebook_cell_language}` | Language of the selected cell, `python` or `markdown` say. |
| `{notebook_type}`          | The notebook type, for example `jupyter-notebook`.         |

#### Terminal

| Variable             | Value                                                                             |
| -------------------- | --------------------------------------------------------------------------------- |
| `{terminal_name}`    | Name of the active terminal, for example `zsh`.                                   |
| `{terminal_count}`   | How many terminals are open.                                                      |
| `{terminal_command}` | The program running in the active terminal, say `npm`. Arguments are never shown. |

By default privacy mode hides the workspace, file, git and terminal variables. Use `vscord.privacy.hide` to pick which of those groups it hides.

## 👨‍💻 Contributing

To contribute to this repository, feel free to create a new fork of the repository and submit a pull request.

1. Fork / Clone the `main` branch.
2. Create a new branch in your fork.
3. Make your changes.
4. Commit your changes and push them.
5. Submit a Pull Request [here](https://github.com/LeonardSSH/vscord/pulls)!

## 👨‍💻 Adding a new language

We have a guide for adding a new language [here](ADDING_LANGUAGE.md)!

## 🎉 Thanks

- [discordjs](https://github.com/discordjs/) - Creator of Discord RPC Client
- [iCrawl](https://github.com/iCrawl) - Creator of [discord-vscode](https://github.com/iCrawl/discord-vscode)
- [Satoqz](https://github.com/Satoqz) - Creator of [vscode-discord](https://github.com/Satoqz/vscode-discord/)

_Much of the code in this repository is based on [iCrawl/discord-vscode](https://github.com/iCrawl/discord-vscode) & [Satoqz/vscode-discord](https://github.com/Satoqz/vscode-discord). This extension would not exist without them._

## 📋 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

[vsmp-link]: https://marketplace.visualstudio.com/items?itemName=LeonardSSH.vscord
[ovsx-link]: https://open-vsx.org/extension/LeonardSSH/vscord
[shield-vsmp-version]: https://img.shields.io/visual-studio-marketplace/v/LeonardSSH.vscord?label=Visual%20Studio%20Marketplace
[shield-vsmp-downloads]: https://img.shields.io/visual-studio-marketplace/d/LeonardSSH.vscord
[shield-vsmp-installs]: https://img.shields.io/visual-studio-marketplace/i/LeonardSSH.vscord
[shield-vsmp-rating]: https://img.shields.io/visual-studio-marketplace/r/LeonardSSH.vscord
[shield-ovsx-version]: https://img.shields.io/open-vsx/v/LeonardSSH/vscord?label=OpenVSX%20Marketplace
[shield-ovsx-downloads]: https://img.shields.io/open-vsx/dt/LeonardSSH/vscord
[shield-ovsx-rating]: https://img.shields.io/open-vsx/rating/LeonardSSH/vscord
[github-workflows-ci]: https://github.com/leonardssh/vscord/actions/workflows/CI.yml
[shield-workflows-ci]: https://github.com/leonardssh/vscord/actions/workflows/CI.yml/badge.svg
[github-workflows-cd]: https://github.com/leonardssh/vscord/actions/workflows/CD.yml
[shield-workflows-cd]: https://github.com/leonardssh/vscord/actions/workflows/CD.yml/badge.svg
[gitter-vscord-support]: https://gitter.im/LeonardSSH/vscord-support?utm_source=badge&utm_medium=badge&utm_campaign=pr-badge
[shield-gitter-support]: https://img.shields.io/badge/gitter-support%20chat-green?color=40aa8b

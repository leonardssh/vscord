# Adding a language

File icons are picked using the table in [src/modules/language/icons.json](/src/modules/language/icons.json). The images live in [assets/icons/](/assets/icons/), and each entry in the table is named after its PNG.

If you just want an icon for yourself, there's no need to touch vscord at all. Point the file at any icon that already exists using `vscord.behaviour.additionalFileMapping`:

```json
"vscord.behaviour.additionalFileMapping": {
    ".tpl": "html",
    "/^justfile$/i": "makefile"
}
```

Need an icon vscord doesn't have? Map the file to a new name, then give that name an image in `vscord.images.icons`. Discord downloads the image itself, so it has to be at a public URL:

```json
"vscord.behaviour.additionalFileMapping": {
    ".roc": "roc"
},
"vscord.images.icons": {
    "roc": "https://raw.githubusercontent.com/<user>/<repo>/main/roc.png"
}
```

`vscord.images.icons` works for vscord's own icons too, so you can replace `"ts"` or `"vscode"` if you don't like them. Anything you leave out still comes from vscord.

## The icon table

An entry can have up to four lists:

```json
"docker": {
    "languages": ["dockerfile", "dockercompose"],
    "filenames": ["docker-sync.yml"],
    "patterns": ["^(dockerfile|docker-compose)"],
    "extensions": [".dockerfile", ".dockerignore", ".dockercompose"]
}
```

vscord tries them in this order and uses the first match:

1. `filenames` matches the whole file name, for example `package.json`.
2. `patterns` are regular expressions tested against the file name. Reach for these only when a list of names really won't do. They're harder to read and easy to get wrong.
3. `extensions` are tried longest first, so `foo.blade.php` hits `.blade.php` before `.php`. Extensions can contain dots, and a file called `.bashrc` counts as having the extension `.bashrc`.
4. `languages` is the language ID VS Code gave the file.

Write file names and extensions in lower case. Matching ignores case anyway. Each file name and extension can only appear once across the whole table, and a test will fail if two entries claim the same one.

Please keep the entries sorted by name.

### Finding a language ID

1. Open a file in that language.
2. Run `Change Language Mode` from the command palette.
3. The ID is in brackets after the language name. `C++ (cpp)` means the ID is `cpp`.

Language IDs come from whatever extension adds support for the language, and not everyone has that extension installed. So add the file extensions as well, not just the ID.

## Adding an icon

Drop the PNG in `assets/icons/` and add an entry with the same name to `icons.json`. A test fails if an entry points at a PNG that doesn't exist, or if a PNG isn't used by any entry.

Don't rename or delete existing icons, ever. People link to them directly from their own settings, and CI fails if one disappears.

## Icon requirements

### Size

- The icon should be 1024px x 1024px.
- Please use PNG file format. Note that this does **NOT** mean that the icon should have a transparent background.
- Recommend logo size is 512px x 512px.

### Color

> [!TIP]
> It is recommended to use HSL instead of RGB.

How to create background color:

1. Use the hue of the primary logo color
2. In the HSL color picker, change the saturation to about 20-30% and the lightness to about 15-20%

Here are some examples:

| ![Rust](./assets/icons/rust.png) | ![Holy C](./assets/icons/holyc.png) | ![QML](./assets/icons/qml.png) | ![JSX](./assets/icons/jsx.png) | ![Yarn](./assets/icons/yarn.png) |
| :------------------------------: | :---------------------------------: | :----------------------------: | :----------------------------: | :------------------------------: |
|               Rust               |               Holy C                |              QML               |              JSX               |               Yarn               |

### Logo

- You should use the official logo of the language UNLESS it's necessary to use other icon (e.g. the logo is too complex)
- The icon should be minimalistic.

## Missing icons

Can't make an icon yourself? That's fine. Add the language to this list and maybe someone else will pick it up.

Use the following format `<Language Name> (<Language Icon.png>) ([Link to language website / information about the language])` where `<>` is required, `[]` is optional

Example: `C++ (cpp.png) (https://en.wikipedia.org/wiki/C%2B%2B)`

- Example ([example.png](https://example.com)) [Website](https://example.com)

# List the commands
default:
    @just --list

# Run the shop and open it in the browser
run: install
    npm run dev -- --open

# Build it and open it as the installation shows it, without on-screen buttons
kiosk: install
    npm run build
    npm run preview -- --open "/?kiosk"

# Run the tests
test: install
    npm test

# Print whole stories: luck is -1, 0 or 1 (e.g. just story 1 5)
story luck="0" count="1": install
    npm run -s story -- {{luck}} {{count}}

# Install packages if they are missing or out of date
[private]
install:
    @[ node_modules/.package-lock.json -nt package-lock.json ] || (npm install && touch node_modules/.package-lock.json)

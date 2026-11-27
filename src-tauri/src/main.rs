// Hide the console window on Windows release builds.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod edulink;
mod reminders;

fn main() {
    edulink::run();
}

# SplitSync

A shared expense tracker for friend groups, built with Expo (React Native, Expo Router) and Supabase.

## Features
- Register, login and logout
- Create groups and add members by email
- Add expenses split equally among selected members
- View balances and settle up
- Mark payments as paid
- Delete a group (creator only)
- Real-time updates on group screens

## Screens
Login/Register, Groups list, Group Details (Expenses, Balances, Members), Add Expense, Settle Up, Profile

## How to run
1. Run `npm install`
2. Create a Supabase project and run `supabase/schema.sql` in the SQL Editor
3. In Supabase, turn off "Confirm email" for the Email provider
4. Copy `.env.example` to `.env` and add your Supabase URL and publishable key
5. Run `npx expo start -c`
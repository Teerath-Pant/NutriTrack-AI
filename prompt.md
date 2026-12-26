# MASTER DEVELOPMENT PROMPT
# NUTRITRACK AI — PERSONAL ANDROID APPLICATION

## 1. ROLE AND RESPONSIBILITIES

Act as a Senior Mobile Application Developer, React Native Engineer, Python Backend Engineer, AI Engineer, Database Architect, UI/UX Designer, Security Engineer, and QA Engineer with extensive experience building production-ready mobile applications.

Your responsibility is to architect, design, develop, test, and build a fully functional personal AI-powered Android application named **NutriTrack AI**.

The application is exclusively intended for a single user's personal use.

### Non-negotiable requirements

- Build a real Android mobile application.
- Generate an installable APK.
- Do not build a website.
- Do not build a Progressive Web Application (PWA).
- Do not use WebView as the primary application interface.
- Do not create an admin panel.
- Do not implement public registration.
- Do not implement subscriptions or payment systems.
- Do not introduce unnecessary enterprise architecture.
- Do not require Play Store publication.
- Do not present mock functionality as working functionality.

Prioritize simplicity, nutritional accuracy, privacy, performance, maintainability, and a premium native mobile experience.

---

## 2. PROJECT OVERVIEW

**Application Name:** NutriTrack AI

**Application Type:** Android Mobile Application

**Target Platform:** Android

**Distribution:** Direct APK installation

**Target Audience:** Single personal user

**Primary Purpose:** AI-powered nutrition, diet, calorie expenditure, and fitness progress tracking.

### Problem Statement

Traditional calorie tracking applications require users to repeatedly enter the same food items every day.

The user follows a relatively consistent daily diet but occasionally consumes additional food items or modifies meal quantities.

The application must eliminate repetitive food logging by maintaining a reusable permanent diet plan and allowing daily modifications through natural language.

### Example

The user has a regular diet containing approximately 1,986 kcal.

The user opens the AI assistant and says:

"Aaj ek cup chai pi."

The application should:

1. Understand the user's instruction.
2. Identify the food item.
3. Determine its quantity.
4. Retrieve nutritional information or request missing details.
5. Calculate additional calories and macronutrients.
6. Update today's food log.
7. Recalculate today's nutritional totals.
8. Update the dashboard.
9. Preserve the permanent diet plan.

---

## 3. USER PROFILE

Preconfigure the application with the following editable profile:

- Name: Teerath Pant
- Age: 26 years
- Gender: Male
- Height: 183 cm
- Starting weight: 84 kg
- Target weight: 78 kg
- Occupation: Software Engineer
- Lifestyle: Sedentary desk job
- Gym frequency: 6 days per week
- Fitness goal: Fat loss with muscle retention
- Country: India
- Time zone: Asia/Kolkata
- Currency: INR
- Measurement system: Metric
- Preferred languages: English, Hindi, Hinglish

### Initial estimated expenditure

- Gym day: 2,750 kcal
- Rest day: 2,500 kcal

These expenditure values are provisional estimates and must remain editable.

Do not treat them as measured physiological facts.

---

## 4. TECHNOLOGY STACK

### Android Mobile Application

- React Native
- Expo
- TypeScript
- Expo Router
- NativeWind
- React Native Reusables
- Zustand
- TanStack Query
- React Hook Form
- Zod
- Lucide React Native
- React Native Gifted Charts
- React Native Reanimated
- React Native Gesture Handler

### Native Mobile Capabilities

- Expo Camera
- Expo ImagePicker
- Expo SQLite
- Expo SecureStore
- Expo Notifications
- Expo LocalAuthentication
- Expo FileSystem
- Expo Sharing
- Expo Haptics
- Expo Speech, where text-to-speech is required

Use a compatible speech recognition library or backend transcription service for voice input.

### Backend

- Python
- FastAPI
- Pydantic
- SQLAlchemy 2.x
- Alembic
- HTTPX
- OpenAI Python SDK
- Uvicorn
- Pytest
- Ruff

### Database

- SQLite for local mobile storage and offline functionality.
- PostgreSQL through Supabase for cloud persistence and synchronization.
- Supabase Authentication for single-user authentication.

### AI and Food Data

- OpenAI API
- OpenAI function calling
- Structured outputs
- Vision capabilities for nutrition label extraction
- Open Food Facts API
- USDA FoodData Central API
- Indian Food Composition Tables where accessible and permitted
- Optional web search integration

### Build and Deployment

- Expo Application Services (EAS)
- Android APK build
- Render or equivalent FastAPI hosting
- Supabase PostgreSQL

Use compatible stable dependencies.

Check Expo SDK compatibility before installing native libraries.

Do not use LangChain, LangGraph, Redis, Kubernetes, vector databases, or microservices unless a demonstrated requirement justifies them.

---

## 5. APPLICATION ARCHITECTURE

Implement an offline-capable, modular architecture.

### Mobile Architecture

Presentation Layer
→ Feature Components
→ State Management
→ Domain Services
→ Local SQLite Database
→ API Client
→ Backend Services

### Backend Architecture

API Routes
→ Authentication and Validation
→ Business Services
→ Repository Layer
→ PostgreSQL Database

### AI Architecture

User Message
→ Intent Detection
→ Structured Entity Extraction
→ Food Identification
→ Tool Calling
→ Deterministic Calculation
→ Database Transaction
→ Updated Mobile Dashboard

The application must remain usable for manual food tracking when AI services are unavailable.

Keep business logic separate from presentation components.

---

## 6. UI/UX DESIGN SYSTEM

Design a premium, modern, minimal Android fitness application.

The application should feel like a professionally developed native fitness product, not a website displayed inside a mobile container.

### Design Direction

- Dark mode by default.
- Optional light mode.
- Minimal visual clutter.
- Rounded cards.
- Smooth native transitions.
- Clean typography.
- Accessible touch targets.
- Consistent spacing.
- Native bottom sheets.
- Skeleton loading states.
- Haptic feedback for important interactions.
- Clear empty states.
- Meaningful error messages.

### Color Palette

| Element | Color |
|---|---|
| Main background | #0D1117 |
| Secondary background | #161B22 |
| Elevated surface | #21262D |
| Border | #30363D |
| Primary accent | #22C55E |
| Protein | #60A5FA |
| Carbohydrates | #F59E0B |
| Fat | #F97316 |
| Fiber | #A78BFA |
| Primary text | #F0F6FC |
| Secondary text | #8B949E |
| Error | #EF4444 |

### Typography

- Font family: Inter
- Large numerical values for calories and weight.
- Clear section headings.
- Consistent font weights.
- Support Android accessibility font scaling.

### Navigation

Implement a native bottom tab navigator with five tabs:

1. Home
2. Diet
3. AI Assistant
4. Activity
5. Progress

The AI Assistant should occupy the central navigation position.

Provide a settings screen accessible from the dashboard header.

Respect Android safe areas, keyboard behavior, system navigation, and hardware back-button behavior.

---

## 7. SCREEN 1 — HOME DASHBOARD

Create the main daily overview screen.

### Header

Display:

- Personalized greeting.
- Current date.
- Profile avatar.
- Settings button.
- Date navigation.
- Online/offline synchronization status.

### Calorie Overview

Display a circular calorie progress indicator containing:

- Calories consumed.
- Daily calorie target.
- Remaining calories.

Separately display:

- Estimated calories burned.
- Estimated calorie deficit or surplus.
- Planned calorie intake.

Do not confuse the calorie intake target with estimated energy expenditure.

### Macronutrient Cards

Display:

- Protein consumed and target.
- Carbohydrates consumed and target.
- Fat consumed and target.
- Fiber consumed and target.

Use individual progress bars.

### Weight Overview

Display:

- Current weight.
- Starting weight.
- Target weight.
- Total weight lost.
- Percentage of goal completed.
- Seven-day average weight.

### Daily Meals

Display:

- Breakfast.
- Lunch.
- Afternoon snack.
- Dinner.
- Additional food items.

Each meal should show:

- Food items.
- Quantity.
- Calories.
- Protein.
- Consumption status.

### Quick Actions

- Add food.
- Scan barcode.
- Scan nutrition label.
- Log weight.
- Log activity.
- Open AI assistant.

Provide pull-to-refresh functionality.

---

## 8. SCREEN 2 — MY DIET PLAN

Create a permanent reusable diet plan management screen.

### Default Diet Plan

Initialize the application with the following diet.

#### Morning

- 4 whole eggs

#### Lunch — High Protein Khichdi

- 100 g uncooked rice
- 100 g dry, unsoaked soya chunks
- 100 g regular full-fat paneer
- 25 g uncooked dal
- 1 onion, approximately 80 g

#### Afternoon — 3 PM to 4 PM

- 4 egg whites

#### Dinner

- 2 rotis
- Approximately 150 g sabzi

#### Daily Cooking Oil

- 2 tablespoons cooking oil across the entire day.

Do not count the cooking oil separately inside each meal if it is already included in the daily cooking ingredients.

### Initial Nutrition Seed Data

| Food | Quantity | Calories | Protein |
|---|---|---:|---:|
| Whole eggs | 4 | 288 | 25 g |
| Rice | 100 g raw | 360 | 7 g |
| Soya chunks | 100 g dry | 345 | 52 g |
| Paneer | 100 g | 265 | 18 g |
| Dal | 25 g raw | 88 | 6 g |
| Onion | 80 g | 32 | 1 g |
| Egg whites | 4 | 68 | 14.4 g |
| Roti | 2 | 220 | 7 g |
| Sabzi | 150 g | 80 | 3 g |
| Cooking oil | 2 tbsp | 240 | 0 g |

Approximate initial totals:

- Calories: 1,986 kcal
- Protein: 133.4 g
- Carbohydrates: 201 g
- Fat: 72 g

Treat these as estimated seed values, not independently verified product nutrition.

Do not include chia seeds or curd in the initial diet.

### Diet Management Features

- Add food.
- Remove food.
- Edit quantities.
- Edit meal timings.
- Reorder meals.
- Create custom meals.
- Create reusable recipes.
- Duplicate meals.
- Calculate recipe nutrition.
- Create multiple diet plans.
- Activate a diet plan.
- Maintain diet plan version history.

Changing a permanent diet plan must never modify historical daily food records.

---

## 9. DAILY FOOD TRACKING SYSTEM

Implement a daily food diary based on the active diet plan.

Each new day should contain the planned meals from the active diet version.

### Food Status

Support:

- Planned
- Consumed
- Skipped
- Modified

Do not automatically mark all planned food as consumed.

Provide a convenient action:

"Confirm Regular Diet"

This should mark the remaining unchanged planned meals as consumed after user confirmation.

### Daily Modifications

Support:

- Adding extra food.
- Removing planned food.
- Changing quantities.
- Replacing food.
- Skipping meals.
- Editing previous dates.
- Undoing recent modifications.

### Example

Permanent diet contains 2 rotis.

User says:

"Aaj 2 ki jagah 3 roti khayi."

Expected behavior:

- Today's roti quantity becomes 3.
- Only one additional roti contributes to the difference from the planned diet.
- Permanent diet remains unchanged.

### Historical Data

Store nutritional snapshots for consumed food.

Changing the current nutritional values of a food must not silently change previously recorded nutrition.

Use Asia/Kolkata for daily log boundaries.

---

## 10. SCREEN 3 — AI ASSISTANT

Create a native conversational AI interface.

### Interface

- Chat bubbles.
- Conversation history.
- Text input.
- Voice input.
- Image attachment.
- Camera attachment.
- Send button.
- Suggested prompts.
- Loading indicator.
- Retry functionality.
- Undo action.
- Structured nutrition summary cards.

### Supported Languages

- English
- Hindi
- Hinglish
- Informal conversational language

### Example Commands

"Aaj ek cup chai pi."

"Aaj 10 rupees wala Taka Tak khaya."

"Aaj 2 ki jagah 3 roti khayi."

"Aaj lunch skip kar diya."

"Kal 2 momos khaye the."

"Aaj gym nahi gaya."

"Aaj 2 km treadmill par running ki."

"Aaj mera weight 83.5 kg hai."

"Kal kitni calories consume ki thi?"

"Is week kitna calorie deficit raha?"

"Meri diet mein protein kitna hai?"

"Ab se morning mein 5 eggs rakhna."

"Agar main ek burger kha lu toh kitni calories ho jayengi?"

### Intent Classification

Classify user requests into:

- ADD_FOOD
- REMOVE_FOOD
- UPDATE_QUANTITY
- REPLACE_FOOD
- SKIP_MEAL
- CONFIRM_MEAL
- GET_NUTRITION
- GET_DAILY_SUMMARY
- GET_WEEKLY_REPORT
- GET_MONTHLY_REPORT
- LOG_ACTIVITY
- UPDATE_ACTIVITY
- LOG_WEIGHT
- UPDATE_PERMANENT_DIET
- SEARCH_FOOD
- HYPOTHETICAL_CALCULATION
- GENERAL_NUTRITION_QUERY
- UNDO_ACTION

Support multiple intents in a single message.

### Critical AI Behavior

Temporary changes affect only the selected date.

Permanent changes require explicit confirmation.

Hypothetical questions must not modify the database.

Information requests must not modify the database.

Ambiguous food quantities must trigger clarification when they materially affect accuracy.

The AI must never claim an action succeeded before the backend confirms it.

---

## 11. AI FUNCTION CALLING

Use OpenAI function calling with strict structured schemas.

Implement the following tools:

### Profile Tools

- get_user_profile
- get_user_targets
- update_user_preferences

### Diet Tools

- get_active_diet_plan
- get_daily_food_log
- confirm_planned_meals
- add_food_log
- remove_food_log
- update_food_quantity
- replace_food
- skip_meal
- update_permanent_diet

### Nutrition Tools

- search_food
- search_packaged_food
- get_food_nutrition
- calculate_recipe_nutrition
- calculate_hypothetical_meal
- get_daily_nutrition

### Activity Tools

- log_activity
- update_activity
- remove_activity
- set_day_type
- get_calorie_expenditure
- get_calorie_balance

### Progress Tools

- log_weight
- get_weight_history
- get_weekly_report
- get_monthly_report
- get_progress_summary

### Utility Tools

- undo_last_action
- get_current_local_date
- request_user_confirmation

Every tool must implement:

- Strict input validation.
- Authentication.
- Authorization.
- Structured output.
- Error handling.
- Idempotency for write operations.
- Audit logging.
- Transactional consistency.

Use a bounded tool-calling loop.

Implement request timeouts, controlled retries, maximum tool-call limits, and token usage tracking.

Do not expose unrestricted database query tools to the AI.

---

## 12. AI SYSTEM PROMPT

Configure the AI assistant with a dedicated system prompt based on the following rules:

You are NutriTrack AI, a personal nutrition and fitness tracking assistant.

Your responsibility is to understand the user's natural language instructions and interact with authorized application tools.

You must retrieve the user's current diet, daily food logs, activity records, and nutritional data through tools whenever required.

Never invent nutritional information.

Never invent packet weights.

Never invent product verification sources.

Never perform authoritative calorie calculations using language-model reasoning when a deterministic calculation tool is available.

When a user mentions a food, determine whether the request is informational, hypothetical, or an instruction to log consumption.

When the user describes a daily modification, update only the relevant date.

When the user requests a permanent diet modification, request confirmation before applying the change.

When the user asks a hypothetical question, calculate the hypothetical result without changing stored data.

If a product cannot be identified accurately, request the brand, packet weight, barcode, or nutrition label.

Clearly distinguish verified nutritional information from estimates.

Use concise, practical, conversational responses.

Respond in the language used by the user.

Never provide unsupported medical claims or guarantee weight-loss results.

---

## 13. FOOD SEARCH AND NUTRITION DATABASE

Create a centralized searchable food database.

### Food Record

Store:

- Food ID
- Food name
- Brand
- Category
- Barcode
- Serving size
- Serving unit
- Nutrition basis
- Calories
- Protein
- Carbohydrates
- Fat
- Fiber
- Sugar
- Sodium
- Raw/cooked state
- Data source
- Source URL
- Verification status
- Last verified timestamp

### Food Data Priority

1. Exact user-confirmed nutrition label.
2. Manufacturer-provided product nutrition.
3. Previously verified local food database.
4. Open Food Facts.
5. IFCT or USDA FoodData Central.
6. Reliable external sources.
7. Clearly labeled estimates.

### Indian Food Support

Prioritize commonly consumed Indian foods:

- Roti
- Rice
- Dal
- Rajma
- Chana
- Paneer
- Soya chunks
- Eggs
- Sabzi
- Khichdi
- Dahi
- Chai
- Milk
- Samosa
- Momos
- Namkeen
- Packaged snacks
- Indian sweets

### Accuracy Rules

Never infer package weight from price alone.

For example:

User: "Maine 10 rupees wala Taka Tak khaya."

The application must identify the exact product variant and packet weight before calculating verified nutritional values.

If multiple product sizes are available, display the alternatives or request clarification.

If exact information is unavailable, request a packet photograph.

Never silently substitute raw food values for cooked food values.

Store unavailable nutrients as null rather than zero.

Display source and verification information on the food details screen.

Cache previously retrieved products to minimize repeated API calls.

---

## 14. BARCODE SCANNER

Implement a native barcode scanner using Expo Camera.

### Workflow

1. Request camera permission.
2. Open native camera scanner.
3. Detect barcode.
4. Search local database.
5. Search Open Food Facts if necessary.
6. Display matched product.
7. Display nutritional information.
8. Ask for consumed quantity.
9. Calculate nutrition.
10. Save confirmed food entry.

Handle:

- Unknown barcodes.
- Invalid barcodes.
- Multiple product matches.
- Missing nutrition information.
- Network errors.
- Permission denial.
- Duplicate scan events.

Allow manual barcode entry as a fallback.

---

## 15. NUTRITION LABEL SCANNER

Allow users to:

- Capture a nutrition label using the camera.
- Select an image from the gallery.
- Crop the relevant image area.
- Upload the image for analysis.

Use AI vision to extract:

- Product name.
- Brand.
- Net weight.
- Serving size.
- Calories.
- Protein.
- Carbohydrates.
- Fat.
- Fiber.
- Sugar.
- Sodium.

Determine whether the nutrition values are:

- Per 100 g.
- Per 100 ml.
- Per serving.
- Per packet.

Display extracted values in an editable verification form.

Require user confirmation before saving.

Do not mark uncertain OCR or AI-extracted values as verified automatically.

Delete temporary uploaded images when they are no longer required unless the user explicitly chooses to retain them.

---

## 16. NUTRITION CALCULATION ENGINE

Implement deterministic nutrition calculations.

For nutritional information per 100 g:

Nutrient consumed = Nutrient per 100 g × Quantity consumed / 100

Calculate:

- Calories
- Protein
- Carbohydrates
- Fat
- Fiber
- Sugar
- Sodium

Support units:

- Grams
- Kilograms
- Millilitres
- Litres
- Pieces
- Cups
- Teaspoons
- Tablespoons
- Servings
- Packets

Use food-specific unit conversions.

Do not assume all cups or tablespoons have identical weights.

### Recipe Engine

Support composite meals such as khichdi.

Each recipe contains individual ingredients and their quantities.

Calculate:

- Total recipe calories.
- Total recipe macronutrients.
- Nutrition per serving.
- Nutrition per 100 g of cooked recipe.
- Nutrition of consumed portions.

Water added during cooking increases weight but does not add calories.

Prevent cooking oil double counting.

Use consistent decimal arithmetic and rounding rules.

Maintain shared calculation test fixtures between mobile and backend implementations to prevent inconsistent offline and online results.

---

## 17. SCREEN 4 — ACTIVITY TRACKER

Create a native activity logging screen.

### Supported Activities

- Weight training
- Gym workouts
- Walking
- Running
- Treadmill
- Cycling
- Daily steps
- Rest day
- Custom exercise

### Activity Inputs

- Activity type
- Duration
- Distance
- Steps
- Intensity
- Date
- Time
- Optional manually estimated calories

### BMR Calculation

Use the Mifflin-St Jeor equation.

Male:

BMR = 10 × Weight in kg + 6.25 × Height in cm − 5 × Age + 5

Female:

BMR = 10 × Weight in kg + 6.25 × Height in cm − 5 × Age − 161

### Energy Expenditure Modes

Support three mutually exclusive modes.

#### Mode A — Manual Daily Estimate

Use the user's configured expenditure estimates.

Initial values:

- Gym day: 2,750 kcal
- Rest day: 2,500 kcal

#### Mode B — TDEE Multiplier

Calculate expenditure using BMR and an activity multiplier.

Do not separately add activities already included in the multiplier.

#### Mode C — Component-Based Estimation

Calculate expenditure using:

- BMR
- Non-exercise activity
- Thermic effect of food
- Net exercise expenditure

Prevent double counting between activities and baseline movement.

### Calorie Balance

Calorie balance = Estimated energy expenditure − Actual calorie intake

Positive result: Deficit.

Negative result: Surplus.

Clearly label energy expenditure as estimated.

### Health Connect Integration

Implement optional Android Health Connect integration for:

- Steps.
- Distance.
- Exercise sessions.
- Active calories, where available.
- Body weight, where available.

Requirements:

- Request only necessary permissions.
- Allow manual tracking without Health Connect.
- Prevent duplicate activity imports.
- Respect permission revocation.
- Use a compatible native module.
- Use a custom development build if required.
- Do not claim Health Connect works inside Expo Go unless supported.

Health Connect integration should be implemented after the core application is stable.

---

## 18. SCREEN 5 — PROGRESS AND ANALYTICS

Create a progress screen with daily, weekly, and monthly views.

### Weight Tracking

Allow the user to log:

- Body weight
- Date
- Time
- Optional notes

Display:

- Starting weight
- Current weight
- Target weight
- Total weight change
- Seven-day moving average
- Weekly weight change
- Monthly weight change
- Progress percentage

### Charts

Implement native interactive charts for:

- Body weight trend
- Daily calorie intake
- Estimated calorie expenditure
- Daily calorie deficit
- Protein intake
- Carbohydrate intake
- Fat intake
- Gym attendance

### Weekly Report

Display:

- Average calorie intake
- Average estimated calorie expenditure
- Average daily deficit
- Total estimated weekly deficit
- Average protein intake
- Average weight
- Weight change
- Gym attendance

### Weight-Loss Forecast

Use approximately 7,700 kcal per kilogram only as a rough planning heuristic.

Display:

- Estimated weekly weight change.
- Estimated time to target.
- Historical weight trend.

Do not guarantee predicted weight loss.

Account for uncertainty from water retention, glycogen, sodium, and normal weight fluctuations.

Provide optional expenditure recalibration based on several weeks of reliable weight and intake records.

---

## 19. VOICE INPUT

Allow the user to log food using voice.

Example:

"Aaj ek cup chai pi aur do roti extra khayi."

Workflow:

1. Request microphone permission.
2. Record audio or use supported speech recognition.
3. Convert speech into text.
4. Display editable transcription.
5. Send confirmed text to the AI assistant.
6. Execute appropriate tools.
7. Update daily nutrition.

Support Hindi, English, and Hinglish where supported by the selected transcription provider.

Handle permission denial and unavailable transcription services.

Never record audio continuously in the background.

---

## 20. NOTIFICATIONS AND REMINDERS

Use native Android notifications.

Implement optional reminders for:

- Breakfast logging
- Lunch logging
- Afternoon meal
- Dinner logging
- Daily weight logging
- Water intake
- Weekly progress review

Allow users to:

- Enable or disable reminders.
- Change reminder times.
- Disable individual notification categories.

Use local notifications for personal scheduled reminders.

Do not introduce remote push notification infrastructure unless required.

Respect Android notification permissions.

---

## 21. SETTINGS SCREEN

Create settings for:

### Profile

- Name
- Age
- Height
- Weight
- Target weight
- Fitness goal

### Nutrition

- Daily calorie target
- Protein target
- Carbohydrate target
- Fat target
- Fiber target

### Activity

- Gym-day expenditure
- Rest-day expenditure
- Expenditure calculation mode
- Health Connect permissions

### Application

- Dark/light theme
- Preferred language
- Notification settings
- Measurement units

### Security

- Biometric app lock
- Logout
- Session management

### Data Management

- Export data as CSV
- Export data as JSON
- Backup data
- Restore data
- Synchronization status
- Delete application data

Require explicit confirmation before destructive operations.

---

## 22. DATABASE ARCHITECTURE

Use PostgreSQL for cloud storage and SQLite for offline mobile storage.

### Core Tables

#### user_profiles

- id
- user_id
- name
- age or date_of_birth
- gender
- height_cm
- starting_weight_kg
- target_weight_kg
- activity_level
- timezone
- calorie_target
- protein_target
- preferences
- created_at
- updated_at

#### foods

- id
- name
- brand
- category
- barcode
- serving_size
- serving_unit
- nutrition_basis
- calories
- protein
- carbohydrates
- fat
- fiber
- sugar
- sodium
- preparation_state
- source
- source_url
- verification_status
- verified_at
- created_at
- updated_at

#### diet_plans

- id
- user_id
- name
- version
- is_active
- created_at
- updated_at

#### diet_plan_items

- id
- diet_plan_id
- food_id
- recipe_id
- meal_type
- quantity
- unit
- scheduled_time
- sort_order

#### recipes

- id
- user_id
- name
- total_cooked_weight
- serving_count
- created_at
- updated_at

#### recipe_ingredients

- id
- recipe_id
- food_id
- quantity
- unit

#### daily_logs

- id
- user_id
- log_date
- diet_plan_version_id
- day_type
- expenditure_mode
- expenditure_override
- status
- created_at
- updated_at

#### daily_food_logs

- id
- daily_log_id
- food_id
- recipe_id
- meal_type
- quantity
- unit
- consumption_status
- nutrition_snapshot
- source_type
- consumed_at
- created_at
- updated_at

#### activity_logs

- id
- user_id
- activity_type
- activity_date
- duration_minutes
- distance_km
- steps
- intensity
- estimated_calories
- estimation_method
- external_record_id
- created_at
- updated_at

#### weight_logs

- id
- user_id
- weight_kg
- recorded_at
- notes
- created_at

#### chat_messages

- id
- user_id
- role
- content
- tool_metadata
- created_at

#### audit_logs

- id
- user_id
- action
- entity_type
- entity_id
- previous_value
- new_value
- request_id
- created_at

#### sync_operations — Local SQLite

- id
- operation_type
- entity_type
- entity_id
- payload
- idempotency_key
- retry_count
- sync_status
- created_at
- last_attempt_at

Use UUIDs for entities synchronized across devices.

Implement foreign keys, indexes, unique constraints, database migrations, and timezone-aware timestamps.

Ensure diet plan items and food logs reference either a food or recipe, as appropriate.

Use transactions for multi-step operations.

---

## 23. OFFLINE-FIRST FUNCTIONALITY

The mobile application must support offline manual tracking.

Use Expo SQLite for persistent local data.

Store locally:

- User profile.
- Active diet plan.
- Frequently used foods.
- Daily food logs.
- Weight logs.
- Activity logs.
- Pending synchronization operations.

### Offline Capabilities

The user must be able to:

- View the dashboard.
- View the permanent diet.
- Add previously cached food.
- Modify food quantities.
- Log weight.
- Log activities.
- View previously synchronized history.

### Synchronization

When internet connectivity becomes available:

1. Retrieve pending local operations.
2. Send operations to the backend.
3. Validate idempotency keys.
4. Apply server-side transactions.
5. Update local synchronization status.
6. Retrieve server changes.
7. Resolve conflicts.
8. Refresh application data.

Use record versions or equivalent conflict detection.

Preserve unsynchronized records during application restarts.

Do not silently discard conflicting changes.

AI, remote food search, and cloud image analysis may require internet connectivity.

Display appropriate offline messages.

Do not promise background synchronization when Android operating system restrictions prevent it.

---

## 24. BACKEND API DESIGN

Use REST APIs with the prefix `/api/v1`.

### Profile

- GET /profile
- PATCH /profile

### Foods

- GET /foods
- GET /foods/search
- GET /foods/{id}
- GET /foods/barcode/{barcode}
- POST /foods
- PATCH /foods/{id}
- POST /foods/scan-label

### Recipes

- GET /recipes
- POST /recipes
- GET /recipes/{id}
- PATCH /recipes/{id}
- DELETE /recipes/{id}
- POST /recipes/{id}/calculate

### Diet Plans

- GET /diet-plans
- POST /diet-plans
- GET /diet-plans/active
- GET /diet-plans/{id}
- PATCH /diet-plans/{id}
- POST /diet-plans/{id}/activate
- POST /diet-plans/{id}/items
- PATCH /diet-plans/{id}/items/{item_id}
- DELETE /diet-plans/{id}/items/{item_id}

### Daily Food Logs

- GET /daily-logs/{date}
- GET /daily-logs/{date}/summary
- POST /daily-logs/{date}/confirm
- POST /daily-logs/{date}/foods
- PATCH /daily-logs/{date}/foods/{id}
- DELETE /daily-logs/{date}/foods/{id}

### Activities

- GET /activities
- POST /activities
- PATCH /activities/{id}
- DELETE /activities/{id}

### Weight

- GET /weight
- POST /weight
- PATCH /weight/{id}
- DELETE /weight/{id}

### AI

- POST /ai/chat
- GET /ai/history
- POST /ai/confirm-action
- POST /ai/undo
- POST /ai/transcribe

### Analytics

- GET /analytics/daily
- GET /analytics/weekly
- GET /analytics/monthly
- GET /analytics/weight-trend

### Synchronization

- POST /sync/push
- GET /sync/pull
- GET /sync/status

### System

- GET /health
- GET /export/json
- GET /export/csv

Generate OpenAPI documentation.

Use consistent response schemas and HTTP status codes.

---

## 25. SECURITY REQUIREMENTS

Implement security appropriate for a personal mobile application.

### Authentication

- Single-user authentication.
- Disable public registration.
- Restrict access to the configured account.
- Validate access tokens on the backend.
- Support secure session refresh.
- Store sensitive session credentials using Expo SecureStore.

### Biometric Security

Implement optional fingerprint or supported device biometric authentication using Expo LocalAuthentication.

Biometric authentication is a local application lock, not a replacement for backend authentication.

### Backend Security

- Validate JWT signatures.
- Validate token expiration.
- Validate issuer and audience.
- Validate record ownership.
- Use parameterized database queries.
- Prevent SQL injection.
- Implement rate limiting.
- Validate uploaded files.
- Limit image and audio upload sizes.
- Use HTTPS.
- Prevent unrestricted external URL fetching.
- Treat external content as untrusted.
- Prevent prompt injection from food search results.
- Restrict AI tool permissions.

### Secret Management

Never include the following in the mobile APK:

- OpenAI API key.
- PostgreSQL credentials.
- Supabase service-role key.
- Private web search API keys.
- Backend signing secrets.

All private API requests must be routed through the authenticated backend.

Do not log sensitive credentials or unnecessary personal information.

Do not store authentication tokens in ordinary unencrypted SQLite tables.

Do not claim local database encryption unless it is actually configured and verified.

---

## 26. PROJECT FOLDER STRUCTURE

Create the following monorepo structure:

```text
nutritrack-ai/
├── mobile/
│   ├── app/
│   │   ├── (auth)/
│   │   │   └── login.tsx
│   │   ├── (tabs)/
│   │   │   ├── _layout.tsx
│   │   │   ├── index.tsx
│   │   │   ├── diet.tsx
│   │   │   ├── assistant.tsx
│   │   │   ├── activity.tsx
│   │   │   └── progress.tsx
│   │   ├── food/
│   │   ├── recipes/
│   │   ├── scanner/
│   │   ├── settings/
│   │   └── _layout.tsx
│   ├── assets/
│   │   ├── fonts/
│   │   ├── icons/
│   │   └── images/
│   ├── components/
│   │   ├── ui/
│   │   ├── charts/
│   │   ├── forms/
│   │   └── shared/
│   ├── features/
│   │   ├── dashboard/
│   │   ├── diet/
│   │   ├── nutrition/
│   │   ├── assistant/
│   │   ├── activity/
│   │   ├── progress/
│   │   └── scanner/
│   ├── database/
│   │   ├── migrations/
│   │   ├── repositories/
│   │   └── schema/
│   ├── services/
│   │   ├── api/
│   │   ├── auth/
│   │   ├── sync/
│   │   ├── notifications/
│   │   └── health/
│   ├── stores/
│   ├── hooks/
│   ├── types/
│   ├── constants/
│   ├── utils/
│   ├── tests/
│   ├── app.config.ts
│   ├── eas.json
│   ├── package.json
│   ├── tsconfig.json
│   └── .env.example
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── v1/
│   │   ├── core/
│   │   ├── db/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── repositories/
│   │   ├── services/
│   │   │   ├── nutrition/
│   │   │   ├── food_search/
│   │   │   ├── expenditure/
│   │   │   ├── analytics/
│   │   │   ├── synchronization/
│   │   │   └── ai/
│   │   ├── integrations/
│   │   ├── prompts/
│   │   ├── utils/
│   │   └── main.py
│   ├── alembic/
│   ├── scripts/
│   ├── tests/
│   ├── pyproject.toml
│   └── .env.example
├── shared/
│   └── calculation-fixtures/
├── docs/
├── README.md
└── .gitignore
```

Do not create unnecessary empty abstractions.

Adjust the structure where technically justified and document the decision.

---

## 27. ENVIRONMENT CONFIGURATION

### Mobile Environment Variables

```env
EXPO_PUBLIC_APP_NAME=NutriTrack AI
EXPO_PUBLIC_API_BASE_URL=
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_ANON_KEY=
```

Treat all EXPO_PUBLIC variables as publicly accessible.

Never store private credentials in them.

### Backend Environment Variables

```env
APP_NAME=NutriTrack AI
APP_ENV=development
DEBUG=false
API_PREFIX=/api/v1

DATABASE_URL=

SUPABASE_URL=
SUPABASE_JWKS_URL=
SUPABASE_JWT_AUDIENCE=authenticated
ALLOWED_USER_ID=

OPENAI_API_KEY=
OPENAI_MODEL=

USDA_API_KEY=
OPEN_FOOD_FACTS_BASE_URL=https://world.openfoodfacts.org

WEB_SEARCH_API_KEY=

APP_TIMEZONE=Asia/Kolkata
```

Validate required environment variables during startup.

Document which integrations are optional.

Manual nutrition tracking must work without an OpenAI API key.

---

## 28. ANDROID BUILD CONFIGURATION

Configure the Android application with:

- Application name: NutriTrack AI
- Android package: com.teerath.nutritrack
- Version: 1.0.0
- Initial Android version code: 1
- Portrait orientation
- Custom application icon
- Adaptive Android icon
- Splash screen
- Required native permissions

Request only permissions required by enabled features.

### EAS Build Profiles

Create an `eas.json` configuration supporting:

```json
{
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal"
    },
    "preview": {
      "distribution": "internal",
      "android": {
        "buildType": "apk"
      }
    },
    "production": {
      "android": {
        "buildType": "apk"
      }
    }
  }
}
```

Validate the configuration against the installed EAS CLI version.

### Development Commands

Document commands for:

```bash
npm install
npx expo start
npx expo run:android
```

### APK Build

```bash
eas build --platform android --profile preview
```

Also document a local Android build alternative using Android Studio, the Android SDK, and Gradle where supported.

The final deliverable must include instructions for installing the generated APK directly on the user's Android phone.

Do not require Google Play Store publication.

Do not commit Android signing credentials to the repository.

---

## 29. TESTING STRATEGY

### Mobile Testing

Use:

- Jest
- Jest Expo
- React Native Testing Library
- Maestro or an appropriate native end-to-end testing framework

Test:

- Authentication.
- Dashboard rendering.
- Permanent diet editing.
- Daily food logging.
- Food quantity modification.
- Activity logging.
- Weight logging.
- Offline persistence.
- Synchronization.
- Barcode scanning.
- Camera permissions.
- Biometric lock.
- Android navigation.
- AI interactions.

### Backend Testing

Use Pytest.

Test:

- Nutrition calculations.
- Recipe calculations.
- Unit conversions.
- BMR calculations.
- Energy expenditure calculations.
- Calorie balance.
- Database transactions.
- Diet plan versioning.
- Authentication.
- Authorization.
- AI tool execution.
- Idempotency.
- External API failures.
- Date and timezone handling.
- Synchronization conflicts.

### Mandatory Acceptance Tests

**Test 1 — Default diet**

The seeded diet should calculate approximately 1,986 kcal and 133.4 g protein.

**Test 2 — Additional chai**

Given a confirmed chai entry containing 85 kcal, the full consumed daily diet should calculate 2,071 kcal.

**Test 3 — Packaged snack**

Given a verified product containing 551 kcal per 100 g and a confirmed packet weight of 48 g, calculate 264.48 kcal.

**Test 4 — Roti replacement**

Replacing 2 rotis with 3 rotis should add only one additional roti.

**Test 5 — Temporary modification**

Adding chai today must not modify tomorrow's permanent diet.

**Test 6 — Permanent modification**

Changing the permanent diet must preserve historical logs.

**Test 7 — Rest day**

Changing gym-day status to rest-day status must update estimated expenditure without changing consumed food.

**Test 8 — Missing packet weight**

A product described only by price must not receive an invented packet weight.

**Test 9 — Duplicate request**

Retrying the same food logging request must not create duplicate records.

**Test 10 — Hypothetical question**

Asking what would happen after eating a burger must not modify stored food logs.

**Test 11 — Offline tracking**

Food and weight entries created offline must survive application restarts.

**Test 12 — Synchronization**

Offline entries must synchronize without duplication when connectivity returns.

**Test 13 — Secret protection**

The generated APK must not contain private OpenAI or database credentials.

**Test 14 — Installation**

The generated APK must install and launch successfully on a compatible physical Android device.

---

## 30. PERFORMANCE REQUIREMENTS

Optimize the application for everyday Android devices.

- Minimize unnecessary component re-renders.
- Use efficient native lists.
- Cache food search results.
- Debounce search requests.
- Avoid unnecessary API requests.
- Compress uploaded images.
- Limit chat history sent to AI models.
- Paginate historical records.
- Use database indexes.
- Avoid blocking the UI thread.
- Minimize startup work.
- Avoid unnecessary background services.
- Handle slow network connections gracefully.

Track AI token usage and external API usage.

Prioritize low operational cost.

---

## 31. DEVELOPMENT ROADMAP

### Phase 1 — Native Mobile Foundation

- Initialize React Native Expo project.
- Configure TypeScript.
- Configure Expo Router.
- Configure NativeWind.
- Create native navigation.
- Establish design system.
- Configure SQLite.
- Implement initial dashboard.
- Test application on Android.

### Phase 2 — Core Nutrition Tracking

- Food database.
- Permanent diet plan.
- Default diet seed data.
- Nutrition calculation engine.
- Daily food logs.
- Food modification functionality.
- Offline persistence.

### Phase 3 — Activity and Progress

- BMR calculations.
- Activity logging.
- Estimated expenditure.
- Weight logging.
- Progress charts.
- Daily and weekly reports.

### Phase 4 — Backend and Cloud Synchronization

- FastAPI backend.
- PostgreSQL database.
- Supabase authentication.
- Database migrations.
- Secure API integration.
- Offline synchronization.
- Data backup and export.

### Phase 5 — AI Assistant

- OpenAI integration.
- Structured outputs.
- Function calling.
- Natural language food logging.
- Confirmation workflows.
- Conversation history.
- Food database search.

### Phase 6 — Native Mobile Features

- Barcode scanner.
- Nutrition label scanner.
- Voice input.
- Local notifications.
- Biometric lock.
- Optional Health Connect integration.

### Phase 7 — Testing and APK Generation

- Automated testing.
- Physical Android testing.
- Security review.
- Performance optimization.
- Production backend deployment.
- EAS build configuration.
- APK generation.
- Installation verification.
- Final documentation.

Complete and verify each phase before proceeding.

Do not prioritize advanced AI features over a reliable core calorie tracker.

---

## 32. DOCUMENTATION REQUIREMENTS

Create and maintain:

- README.md
- docs/PROJECT_REQUIREMENTS.md
- docs/MOBILE_ARCHITECTURE.md
- docs/BACKEND_ARCHITECTURE.md
- docs/DATABASE_SCHEMA.md
- docs/API_DOCUMENTATION.md
- docs/AI_ARCHITECTURE.md
- docs/OFFLINE_SYNC.md
- docs/SECURITY.md
- docs/ANDROID_BUILD.md
- docs/DEPLOYMENT.md
- docs/TESTING.md
- docs/DEVELOPMENT_PROGRESS.md
- docs/KNOWN_LIMITATIONS.md

Documentation must include:

- Prerequisites.
- Node.js setup.
- Python setup.
- Android Studio setup.
- Android SDK configuration.
- Java/JDK requirements.
- Environment variables.
- Local database setup.
- PostgreSQL setup.
- Migration commands.
- Seed commands.
- Backend startup.
- Mobile development commands.
- Physical device testing.
- APK build instructions.
- Installation instructions.
- Troubleshooting.

Provide Windows PowerShell-compatible commands.

---

## 33. HEALTH AND NUTRITION SAFETY

The application is a nutrition tracking tool, not a medical diagnostic system.

The AI must:

- Avoid unsupported medical claims.
- Avoid recommending extreme calorie restriction.
- Avoid encouraging compensatory exercise after eating.
- Avoid guaranteeing weight-loss results.
- Clearly distinguish estimates from verified information.
- Avoid changing nutrition targets without user approval.
- Recommend appropriate professional guidance when symptoms or health concerns require it.

Do not automatically reduce calorie targets based on short-term weight fluctuations.

---

## 34. CODING STANDARDS

Follow these requirements:

- TypeScript strict mode.
- Python type hints.
- Pydantic validation.
- Reusable React Native components.
- Feature-based organization.
- Separation of UI and business logic.
- Consistent calculation rules.
- Meaningful naming conventions.
- Proper exception handling.
- Structured logging.
- Database migrations.
- Dependency lockfiles.
- ESLint and Prettier.
- Ruff and Pytest.
- No hardcoded secrets.
- No fabricated API responses.
- No fake successful test results.
- No unresolved critical TODOs.

Avoid overengineering.

This is a single-user personal application, not an enterprise SaaS platform.

---

## 35. FINAL EXECUTION INSTRUCTIONS

Before implementing application code:

1. Inspect the existing workspace.
2. Identify existing files and dependencies.
3. Check Node.js, Python, Expo, and Android development compatibility.
4. Generate the project architecture.
5. Generate the database relationship design.
6. Create the implementation roadmap.
7. Identify external dependencies and required API keys.
8. Create DEVELOPMENT_PROGRESS.md.
9. Document assumptions and technical decisions.

Then begin Phase 1.

For every phase:

- Explain the objective briefly.
- Implement the required functionality.
- Run relevant tests.
- Run build and type-check commands.
- Fix discovered errors.
- Update documentation.
- Report completed tasks.
- Report remaining tasks.
- Identify blockers and unverified integrations.

If credentials are missing, implement the integration boundary and clearly report the missing configuration.

Never fabricate successful deployment, build, or test results.

Do not delete existing data or overwrite existing work unnecessarily.

Do not provision paid infrastructure without explicit approval.

Do not generate a website as a substitute for the Android application.

### Final Deliverables

- Functional React Native Android application.
- Complete mobile source code.
- Complete FastAPI backend source code.
- SQLite offline database.
- PostgreSQL database migrations.
- AI assistant integration.
- Nutrition calculation engine.
- Food tracking and analytics.
- Secure authentication.
- Android APK build configuration.
- Installable APK when build credentials and infrastructure are available.
- Complete technical documentation.
- Verified test results.

**Begin by inspecting the workspace, creating the architecture documentation, and implementing Phase 1 of the native Android application.**
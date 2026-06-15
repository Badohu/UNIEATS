<?php
/**
 * FoodUNIEATS — PHP Backend
 * api/auth.php
 *
 * Handles: register, login, logout, session check
 * In a real deployment this connects to MySQL.
 * For demo purposes it uses a JSON file as the "database".
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit; }

session_start();

// ── Simulated DB (JSON file) ─────────────────────────────
define('DB_FILE', __DIR__ . '/db_users.json');

function readUsers(): array {
    if (!file_exists(DB_FILE)) return [];
    return json_decode(file_get_contents(DB_FILE), true) ?? [];
}

function writeUsers(array $users): void {
    file_put_contents(DB_FILE, json_encode($users, JSON_PRETTY_PRINT));
}

function respond(bool $success, string $message, array $data = []): void {
    echo json_encode(array_merge(['success' => $success, 'message' => $message], $data));
    exit;
}

// ── Route ────────────────────────────────────────────────
$body   = json_decode(file_get_contents('php://input'), true) ?? [];
$action = $body['action'] ?? $_GET['action'] ?? '';

switch ($action) {

    // ── REGISTER ─────────────────────────────────────────
    case 'register':
        $name  = trim($body['name']  ?? '');
        $email = strtolower(trim($body['email'] ?? ''));
        $phone = trim($body['phone'] ?? '');
        $pass  = $body['password']   ?? '';

        if (!$name || !$email || !$phone || !$pass)
            respond(false, 'All fields are required.');

        if (!filter_var($email, FILTER_VALIDATE_EMAIL))
            respond(false, 'Invalid email address.');

        if (strlen($pass) < 6)
            respond(false, 'Password must be at least 6 characters.');

        $users = readUsers();

        foreach ($users as $u) {
            if ($u['email'] === $email)
                respond(false, 'An account with this email already exists.');
        }

        $newUser = [
            'id'       => uniqid('u_'),
            'name'     => $name,
            'email'    => $email,
            'phone'    => $phone,
            'password' => password_hash($pass, PASSWORD_DEFAULT),
            'created'  => date('c'),
        ];

        $users[] = $newUser;
        writeUsers($users);

        // Start session
        $_SESSION['user_id']    = $newUser['id'];
        $_SESSION['user_name']  = $newUser['name'];
        $_SESSION['user_email'] = $newUser['email'];
        $_SESSION['user_phone'] = $newUser['phone'];

        respond(true, 'Account created successfully.', [
            'user' => ['id' => $newUser['id'], 'name' => $newUser['name'], 'email' => $newUser['email'], 'phone' => $newUser['phone']]
        ]);
        break;

    // ── LOGIN ─────────────────────────────────────────────
    case 'login':
        $email = strtolower(trim($body['email'] ?? ''));
        $pass  = $body['password'] ?? '';

        if (!$email || !$pass)
            respond(false, 'Email and password are required.');

        $users = readUsers();
        $found = null;

        foreach ($users as $u) {
            if ($u['email'] === $email && password_verify($pass, $u['password'])) {
                $found = $u;
                break;
            }
        }

        if (!$found)
            respond(false, 'Incorrect email or password.');

        $_SESSION['user_id']    = $found['id'];
        $_SESSION['user_name']  = $found['name'];
        $_SESSION['user_email'] = $found['email'];
        $_SESSION['user_phone'] = $found['phone'];

        respond(true, 'Login successful.', [
            'user' => ['id' => $found['id'], 'name' => $found['name'], 'email' => $found['email'], 'phone' => $found['phone']]
        ]);
        break;

    // ── LOGOUT ────────────────────────────────────────────
    case 'logout':
        session_destroy();
        respond(true, 'Logged out.');
        break;

    // ── SESSION CHECK ─────────────────────────────────────
    case 'me':
        if (isset($_SESSION['user_id'])) {
            respond(true, 'Authenticated.', [
                'user' => [
                    'id'    => $_SESSION['user_id'],
                    'name'  => $_SESSION['user_name'],
                    'email' => $_SESSION['user_email'],
                    'phone' => $_SESSION['user_phone'],
                ]
            ]);
        }
        respond(false, 'Not authenticated.');
        break;

    default:
        http_response_code(400);
        respond(false, 'Unknown action.');
}

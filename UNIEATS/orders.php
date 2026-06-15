<?php
/**
 * FoodUNIEATS — PHP Backend
 * api/orders.php
 *
 * Handles: place order, get order history, get single order
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit; }

session_start();

define('ORDERS_FILE', __DIR__ . '/db_orders.json');

function readOrders(): array {
    if (!file_exists(ORDERS_FILE)) return [];
    return json_decode(file_get_contents(ORDERS_FILE), true) ?? [];
}

function writeOrders(array $orders): void {
    file_put_contents(ORDERS_FILE, json_encode($orders, JSON_PRETTY_PRINT));
}

function respond(bool $success, string $message, array $data = []): void {
    echo json_encode(array_merge(['success' => $success, 'message' => $message], $data));
    exit;
}

function requireAuth(): void {
    if (empty($_SESSION['user_id'])) {
        http_response_code(401);
        respond(false, 'Authentication required.');
    }
}

$body   = json_decode(file_get_contents('php://input'), true) ?? [];
$action = $body['action'] ?? $_GET['action'] ?? '';

switch ($action) {

    // ── PLACE ORDER ───────────────────────────────────────
    case 'place':
        requireAuth();

        $items   = $body['items']   ?? [];
        $total   = $body['total']   ?? 0;
        $network = $body['network'] ?? '';
        $phone   = $body['phone']   ?? '';
        $address = $body['address'] ?? '';

        if (empty($items) || !$total || !$phone || !$address)
            respond(false, 'Missing order details.');

        $order = [
            'id'        => 'FE-' . strtoupper(substr(uniqid(), -6)),
            'user_id'   => $_SESSION['user_id'],
            'user_name' => $_SESSION['user_name'],
            'items'     => $items,
            'total'     => (float) $total,
            'network'   => $network,
            'phone'     => $phone,
            'address'   => $address,
            'status'    => 'preparing',
            'created'   => date('c'),
        ];

        $orders   = readOrders();
        $orders[] = $order;
        writeOrders($orders);

        respond(true, 'Order placed successfully.', ['order' => $order]);
        break;

    // ── ORDER HISTORY ─────────────────────────────────────
    case 'history':
        requireAuth();

        $orders     = readOrders();
        $userOrders = array_filter($orders, fn($o) => $o['user_id'] === $_SESSION['user_id']);
        // Most recent first
        $userOrders = array_reverse(array_values($userOrders));

        respond(true, 'OK', ['orders' => $userOrders]);
        break;

    // ── SINGLE ORDER ──────────────────────────────────────
    case 'get':
        requireAuth();

        $id     = $body['id'] ?? $_GET['id'] ?? '';
        $orders = readOrders();
        $order  = null;

        foreach ($orders as $o) {
            if ($o['id'] === $id && $o['user_id'] === $_SESSION['user_id']) {
                $order = $o;
                break;
            }
        }

        if (!$order) respond(false, 'Order not found.');
        respond(true, 'OK', ['order' => $order]);
        break;

    default:
        http_response_code(400);
        respond(false, 'Unknown action.');
}

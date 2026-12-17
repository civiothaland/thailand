<?php
// Fallback directory index for hosts that prioritize index.php.
// The actual staff portal remains in index.html.
$portal = __DIR__ . '/index.html';
if (!is_file($portal)) {
    http_response_code(404);
    exit('Staff portal not found.');
}
readfile($portal);

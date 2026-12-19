<?php
// Which page this is, to mark its link in the menu.
$path = request_path();

// The page's entry module, and the files it imports (see modulepreload below).
$script  ??= 'main.js';
$modules ??= ['components/bookmark-card.js', 'lib/validate.js'];

// This page's own address, for the skip link. <base> applies to every link, so a
// plain href="#content" would open the home page instead of staying here.
// The "./" keeps it inside this app, whatever address the visitor typed.
$here = './' . ltrim(substr((string) ($_SERVER['REQUEST_URI'] ?? '/'), strlen(base_path())), '/');
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <!-- Tells the browser dark mode is supported before the CSS arrives, to help avoid a white flash. -->
    <meta name="color-scheme" content="light dark">
    <title><?= e($title ?? 'VanillaFirst App') ?> · VanillaFirst</title>
<?php if (isset($description)): ?>
    <meta name="description" content="<?= e($description) ?>">
<?php endif ?>
    <!-- Every link below is relative to this base, so the app runs at a domain
         root or in a subfolder (http://localhost/my-app/) without changes. -->
    <base href="<?= e(base_href()) ?>">
    <!-- The tab icon: the SVG stays sharp at any size, the .ico is for browsers that can't use it. -->
    <link rel="icon" href="favicon.ico" sizes="32x32">
    <link rel="icon" href="favicon.svg" type="image/svg+xml">
    <link rel="stylesheet" href="assets/css/main.css">
    <link rel="stylesheet" href="assets/css/components.css">
    <!-- The session's CSRF token, for fetch() calls that write (see assets/js/lib/api.js). -->
    <meta name="csrf-token" content="<?= e(Csrf::token()) ?>">
    <!-- Module scripts are deferred by default. No bundler involved. -->
    <script type="module" src="assets/js/<?= e($script) ?>"></script>
    <!-- Without these lines the browser only finds the imports after the entry module arrives. -->
<?php foreach ($modules as $module): ?>
    <link rel="modulepreload" href="assets/js/<?= e($module) ?>">
<?php endforeach ?>
</head>
<body>
<header class="site-header">
    <!-- Hidden until focused: the first Tab press shows it, so keyboard users can skip the menu.
         It moves focus to the page's h1, which needs id="content" and tabindex="-1". -->
    <a class="skip-link" href="<?= e($here) ?>#content">Skip to main content</a>
    <nav class="container nav" aria-label="Main">
        <a class="logo" href="./">VanillaFirst</a>
        <ul class="nav-links">
            <li><a href="./"<?php if ($path === '/'): ?> aria-current="page"<?php endif ?>>Home</a></li>
            <li><a href="client"<?php if ($path === '/client'): ?> aria-current="page"<?php endif ?>>Client-side</a></li>
            <li><a href="about"<?php if ($path === '/about'): ?> aria-current="page"<?php endif ?>>About</a></li>
            <li><a href="api/bookmarks">API</a></li>
        </ul>
    </nav>
</header>
<main class="container">
<?= $content /* already-rendered HTML from the page template, so not escaped */ ?>
</main>
<footer class="site-footer container">
    <p>Plain HTML, CSS, JavaScript, PHP and SQLite. Zero build steps.</p>
</footer>
</body>
</html>

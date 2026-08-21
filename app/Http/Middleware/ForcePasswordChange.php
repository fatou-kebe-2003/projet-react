<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class ForcePasswordChange
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        // On laisse toujours passer /change-password (et /logout, /me),
        // sinon l'utilisateur ne pourrait jamais changer son mot de passe.
        $exemptPaths = ['change-password', 'v1/change-password', 'logout', 'v1/logout'];

        if ($user && $user->must_change_password && !$request->is(...$exemptPaths)) {
            return response()->json([
                'message' => 'Vous devez changer votre mot de passe avant de continuer.',
                'must_change_password' => true,
            ], 423);
        }

        return $next($request);
    }
}

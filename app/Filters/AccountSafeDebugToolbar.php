<?php

namespace App\Filters;

use App\Libraries\EmailVerification;
use CodeIgniter\Filters\DebugToolbar;
use CodeIgniter\HTTP\IncomingRequest;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;

class AccountSafeDebugToolbar extends DebugToolbar
{
    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null)
    {
        if (isset($_SESSION[EmailVerification::SESSION_KEY])
            || ($request instanceof IncomingRequest && preg_match(
                '~^(?:account(?:/|$)|workspace/\d+/(?:assistant|plan-check)$|admin/reviews/\d+/summary$)~',
                trim($request->getUri()->getRoutePath(), '/')
            ))) {
            return null;
        }
        return parent::after($request, $response, $arguments);
    }
}

<?php

namespace App\Filters;

use App\Models\EventArchive;
use CodeIgniter\Filters\FilterInterface;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;

class ArchiveEndedEvents implements FilterInterface
{
    public function before(RequestInterface $request, $arguments = null)
    {
        (new EventArchive())->archiveEnded();
    }

    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null)
    {
    }
}

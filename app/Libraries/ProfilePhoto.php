<?php

namespace App\Libraries;

use CodeIgniter\HTTP\Files\UploadedFile;
use DomainException;
use RuntimeException;

class ProfilePhoto
{
    private const MAX_BYTES = 5 * 1024 * 1024;
    private const MAX_PIXELS = 4096 * 4096;
    private const AVATAR_SIZE = 256;

    public function encode(?UploadedFile $upload): string
    {
        if ($upload === null || ! $upload->isValid()) {
            if (in_array($upload?->getError(), [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true)) {
                throw new DomainException('Choose a photo up to 5 MB.');
            }
            throw new DomainException('Choose a JPEG, PNG, or WebP photo to upload.');
        }
        if ($upload->getSize() > self::MAX_BYTES) {
            throw new DomainException('Choose a photo up to 5 MB.');
        }

        $path = $upload->getTempName();
        $size = @getimagesize($path);
        if ($size === false || ! in_array($size[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP], true)) {
            throw new DomainException('Choose a valid JPEG, PNG, or WebP photo.');
        }
        [$width, $height] = $size;
        if ($width < 1 || $height < 1 || $width * $height > self::MAX_PIXELS) {
            throw new DomainException('Choose a photo with at most 16 megapixels.');
        }

        $bytes = file_get_contents($path);
        $source = $bytes === false ? false : @imagecreatefromstring($bytes);
        if ($source === false) {
            throw new DomainException('This photo could not be read. Try another JPEG, PNG, or WebP image.');
        }

        // Save only the square avatar; original image data and metadata are discarded.
        $side = min($width, $height);
        $avatar = imagecreatetruecolor(self::AVATAR_SIZE, self::AVATAR_SIZE);
        imagefill($avatar, 0, 0, imagecolorallocate($avatar, 255, 255, 255));
        imagecopyresampled($avatar, $source, 0, 0, intdiv($width - $side, 2), intdiv($height - $side, 2),
            self::AVATAR_SIZE, self::AVATAR_SIZE, $side, $side);

        $stream = fopen('php://memory', 'w+b');
        try {
            if (! imagejpeg($avatar, $stream, 86)) {
                throw new RuntimeException('Profile photo encoding failed.');
            }
            rewind($stream);
            $jpeg = stream_get_contents($stream);
            if ($jpeg === false || $jpeg === '') {
                throw new RuntimeException('Profile photo encoding returned no data.');
            }
            return $jpeg;
        } finally {
            fclose($stream);
        }
    }
}

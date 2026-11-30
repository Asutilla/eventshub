<?php

use App\Libraries\EventReportDocument;
use CodeIgniter\Test\CIUnitTestCase;

/**
 * @internal
 */
final class EventReportDocumentTest extends CIUnitTestCase
{
    public function testWordPackageContainsEditableReportAndBranding(): void
    {
        $bytes = (new EventReportDocument())->generate([
            'event' => [
                'title' => 'Arts & Science <Fair>',
                'date' => '2026-11-28',
                'organizer' => 'Ana Peña',
                'attendees' => 100,
                'budget_cents' => 1_250_001,
            ],
            'team' => [['name' => 'Luis Reyes']],
            'attendance' => ['registered' => 85, 'attended' => 72],
            'tasks' => ['total' => 10, 'completed' => 8, 'allocated_cents' => 1_275_002],
            'requirements' => ['total' => 5, 'completed' => 4],
        ]);

        $temporary = tempnam(WRITEPATH . 'cache', 'report-test-');
        $path = $temporary . '.zip';
        try {
            file_put_contents($path, $bytes);
            $archive = new PharData($path);
            $xml = new DOMDocument();
            $this->assertTrue($xml->loadXML($archive['word/document.xml']->getContent()));
            $xpath = new DOMXPath($xml);
            $xpath->registerNamespace('w', 'http://schemas.openxmlformats.org/wordprocessingml/2006/main');

            $this->assertSame('11906', $xpath->evaluate('string(//w:pgSz/@w:w)'));
            $this->assertSame('16838', $xpath->evaluate('string(//w:pgSz/@w:h)'));
            $this->assertSame(5.0, $xpath->evaluate('count(/w:document/w:body/w:tbl)'));
            $this->assertStringContainsString('r:embed="rIdLogo"', $xml->saveXML());
            $this->assertTrue(isset($archive['word/media/eventshub-mark.png'], $archive['word/styles.xml']));
            $this->assertStringContainsString('Target="media/eventshub-mark.png"', $archive['word/_rels/document.xml.rels']->getContent());

            $values = array_map(static fn (DOMNode $node): string => $node->textContent, iterator_to_array($xpath->query('//w:t')));
            foreach (['Arts & Science <Fair>', 'Ana Peña', 'Luis Reyes', '85', '72', '4 of 5', '₱12,500.01',
                '₱12,750.02', '-₱250.01', 'Remarks', 'Name: Ana Peña', 'Approved by'] as $value) {
                $this->assertContains($value, $values);
            }
        } finally {
            unset($archive);
            unlink($path);
            unlink($temporary);
        }
    }
}

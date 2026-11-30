<?php
$escape = static fn (string $text): string => htmlspecialchars($text, ENT_XML1 | ENT_QUOTES | ENT_DISALLOWED | ENT_SUBSTITUTE, 'UTF-8');
$paragraph = static fn (string $text, string $style = 'Normal'): string =>
    '<w:p><w:pPr><w:pStyle w:val="' . $style . '"/></w:pPr><w:r><w:t xml:space="preserve">'
    . $escape($text) . '</w:t></w:r></w:p>';
$table = static function (string $style, array $widths, array $rows): void {
    // Widths are in twentieths of a point and fill the A4 text area.
    ?>
    <w:tbl>
      <w:tblPr><w:tblStyle w:val="<?= $style ?>"/><w:tblW w:w="<?= array_sum($widths) ?>" w:type="dxa"/><w:tblLayout w:type="fixed"/></w:tblPr>
      <w:tblGrid>
        <?php foreach ($widths as $width): ?><w:gridCol w:w="<?= $width ?>"/><?php endforeach ?>
      </w:tblGrid>
      <?php foreach ($rows as $row): ?>
        <w:tr>
          <w:trPr><w:cantSplit/></w:trPr>
          <?php foreach ($row as $index => $cell): ?>
            <w:tc><w:tcPr><w:tcW w:w="<?= $widths[$index] ?>" w:type="dxa"/></w:tcPr><?= $cell ?></w:tc>
          <?php endforeach ?>
        </w:tr>
      <?php endforeach ?>
    </w:tbl>
    <?php
};

echo '<?xml version="1.0" encoding="UTF-8"?>', "\n";
?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
            xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
            xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"
            xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
            xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">
  <w:body>
    <w:p>
      <w:pPr><w:pStyle w:val="Brand"/></w:pPr>
      <w:r><w:drawing><wp:inline>
        <wp:extent cx="279400" cy="279400"/>
        <wp:docPr id="1" name="EventsHub mark" descr="EventsHub logo"/>
        <a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">
          <pic:pic>
            <pic:nvPicPr><pic:cNvPr id="0" name="eventshub-mark.png"/><pic:cNvPicPr/></pic:nvPicPr>
            <pic:blipFill><a:blip r:embed="rIdLogo"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>
            <pic:spPr>
              <a:xfrm><a:off x="0" y="0"/><a:ext cx="279400" cy="279400"/></a:xfrm>
              <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
            </pic:spPr>
          </pic:pic>
        </a:graphicData></a:graphic>
      </wp:inline></w:drawing></w:r>
      <w:r><w:rPr><w:position w:val="10"/></w:rPr><w:t xml:space="preserve">  EventsHub</w:t></w:r>
    </w:p>

    <?= $paragraph('Event Report', 'ReportTitle') ?>
    <?= $paragraph($title, 'EventTitle') ?>
    <?= $paragraph('Event date: ' . $date, 'Metadata') ?>

    <?= $paragraph('Organizing team', 'SectionTitle') ?>
    <w:p><w:r><w:rPr><w:b/></w:rPr><w:t xml:space="preserve">Organizer: </w:t></w:r><w:r><w:t xml:space="preserve"><?= $escape($organizer) ?></w:t></w:r></w:p>
    <w:p><w:r><w:rPr><w:b/></w:rPr><w:t xml:space="preserve">Team members: </w:t></w:r><w:r><w:t xml:space="preserve"><?= $escape($team) ?></w:t></w:r></w:p>

    <?= $paragraph('Attendance', 'SectionTitle') ?>
    <?php
    $attendanceCells = [];
    foreach ($attendance as $label => $value) {
        $attendanceCells[] = $paragraph($label, 'AttendanceLabel') . $paragraph($value, 'AttendanceValue');
    }
    $table('AttendanceTable', [3328, 3328, 3330], [$attendanceCells]);
    ?>

    <?= $paragraph('Planning progress', 'SectionTitle') ?>
    <?php
    $progressRows = [];
    foreach ($progress as [$leftLabel, $leftValue, $rightLabel, $rightValue]) {
        $progressRows[] = [$paragraph($leftLabel, 'TableText'), $paragraph($leftValue, 'TableValue'),
            $paragraph($rightLabel, 'TableText'), $paragraph($rightValue, 'TableValue')];
    }
    $table('MetricTable', [3610, 1383, 3610, 1383], $progressRows);
    ?>

    <?= $paragraph('Budget (PHP)', 'SectionTitle') ?>
    <?php
    $budgetRows = [];
    foreach ($budget as $label => $amount) {
        $valueStyle = $label === 'Remaining budget' && $overBudget ? 'NegativeValue' : 'TableValue';
        $budgetRows[] = [$paragraph($label, 'TableText'), $paragraph($amount, $valueStyle)];
    }
    $table('MetricTable', [6490, 3496], $budgetRows);
    ?>

    <?= $paragraph('Remarks', 'SectionTitle') ?>
    <?php $table('RemarksTable', [9986], [[$paragraph('', 'RemarkLine') . $paragraph('', 'RemarkLine')]]); ?>

    <?= $paragraph('Sign-off', 'SectionTitle') ?>
    <?php
    $table('SignoffTable', [4893, 200, 4893], [[
        $paragraph('Prepared by', 'SignatureHeading')
            . $paragraph('Name: ' . $organizer, 'SignatureLine')
            . $paragraph('Signature: ________________________', 'SignatureLine')
            . $paragraph('Date: ____________________________', 'SignatureLine'),
        '<w:p/>',
        $paragraph('Approved by', 'SignatureHeading')
            . $paragraph('Name: ___________________________', 'SignatureLine')
            . $paragraph('Title: ____________________________', 'SignatureLine')
            . $paragraph('Signature: ________________________', 'SignatureLine')
            . $paragraph('Date: ____________________________', 'SignatureLine'),
    ]]);
    ?>

    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="960" w:right="960" w:bottom="960" w:left="960" w:header="480" w:footer="480" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>

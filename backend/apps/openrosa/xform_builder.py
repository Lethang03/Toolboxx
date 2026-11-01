import hashlib
import xml.etree.ElementTree as ET


def generate_canonical_xform(form_id: str, title: str, version: str, schema: dict) -> str:
    """
    Generate canonical ODK XForms XML (OpenRosa 1.0 compliant)
    from a deployed FormAsset schema snapshot.
    """
    questions = schema.get('questions', [])
    safe_title = title.replace('<', '&lt;').replace('>', '&gt;')
    
    # XML namespaces
    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<h:html xmlns="http://www.w3.org/2002/xforms"',
        '        xmlns:h="http://www.w3.org/1999/xhtml"',
        '        xmlns:jr="http://openrosa.org/javarosa"',
        '        xmlns:odk="http://www.opendatakit.org/xforms"',
        '        xmlns:orx="http://openrosa.org/xforms"',
        '        xmlns:xsd="http://www.w3.org/2001/XMLSchema">',
        '  <h:head>',
        f'    <h:title>{safe_title}</h:title>',
        '    <model>',
        f'      <instance>',
        f'        <data id="{form_id}" version="{version}">',
    ]

    # Instance data elements
    for q in questions:
        q_name = q.get('name') or q.get('id')
        q_type = str(q.get('type', 'text')).lower()
        if q_type in ('repeat', 'begin_repeat'):
            lines.append(f'          <{q_name} jr:template="">')
            sub_fields = q.get('fields') or q.get('children') or []
            if not sub_fields:
                # default repeat fields if generic
                lines.append('            <name/>')
                lines.append('            <age/>')
            else:
                for sf in sub_fields:
                    sf_name = sf.get('name') or sf.get('id')
                    lines.append(f'            <{sf_name}/>')
            lines.append(f'          </{q_name}>')
        else:
            lines.append(f'          <{q_name}/>')

    lines.append('          <meta>')
    lines.append('            <instanceID/>')
    lines.append('          </meta>')
    lines.append('        </data>')
    lines.append('      </instance>')

    # Bindings
    for q in questions:
        q_name = q.get('name') or q.get('id')
        q_type = str(q.get('type', 'text')).lower()
        
        # ODK XForms type mapping
        if q_type in ('integer', 'int'):
            xml_type = 'int'
        elif q_type in ('decimal', 'number'):
            xml_type = 'decimal'
        elif q_type in ('geopoint', 'gps'):
            xml_type = 'geopoint'
        elif q_type in ('image', 'photo', 'audio', 'video', 'file'):
            xml_type = 'binary'
        elif q_type == 'date':
            xml_type = 'date'
        elif q_type in ('repeat', 'begin_repeat'):
            xml_type = None
        else:
            xml_type = 'string'

        bind_attrs = [f'nodeset="/data/{q_name}"']
        if xml_type:
            bind_attrs.append(f'type="{xml_type}"')
        if q.get('required'):
            bind_attrs.append('required="true()"')
        if q.get('relevant'):
            bind_attrs.append(f'relevant="{q["relevant"]}"')
        if q.get('constraint'):
            bind_attrs.append(f'constraint="{q["constraint"]}"')

        lines.append(f'      <bind {" ".join(bind_attrs)}/>')

        # Sub-bindings for repeat fields
        if q_type in ('repeat', 'begin_repeat'):
            sub_fields = q.get('fields') or q.get('children') or []
            if not sub_fields:
                lines.append(f'      <bind nodeset="/data/{q_name}/name" type="string"/>')
                lines.append(f'      <bind nodeset="/data/{q_name}/age" type="int"/>')
            else:
                for sf in sub_fields:
                    sf_name = sf.get('name') or sf.get('id')
                    sf_type = 'int' if str(sf.get('type', '')).lower() in ('int', 'integer') else 'string'
                    lines.append(f'      <bind nodeset="/data/{q_name}/{sf_name}" type="{sf_type}"/>')

    lines.append('      <bind nodeset="/data/meta/instanceID" type="string" readonly="true()" calculate="concat(\'uuid:\', uuid())"/>')
    lines.append('    </model>')
    lines.append('  </h:head>')

    # Body controls
    lines.append('  <h:body>')
    for q in questions:
        q_name = q.get('name') or q.get('id')
        q_type = str(q.get('type', 'text')).lower()
        q_label = (q.get('label') if isinstance(q.get('label'), str) else None) or \
                  (q.get('label', {}).get('vi') if isinstance(q.get('label'), dict) else None) or \
                  (q.get('label', {}).get('en') if isinstance(q.get('label'), dict) else None) or q_name

        if q_type in ('image', 'photo'):
            lines.append(f'    <upload ref="/data/{q_name}" mediatype="image/*">')
            lines.append(f'      <label>{q_label}</label>')
            lines.append('    </upload>')
        elif q_type == 'audio':
            lines.append(f'    <upload ref="/data/{q_name}" mediatype="audio/*">')
            lines.append(f'      <label>{q_label}</label>')
            lines.append('    </upload>')
        elif q_type == 'video':
            lines.append(f'    <upload ref="/data/{q_name}" mediatype="video/*">')
            lines.append(f'      <label>{q_label}</label>')
            lines.append('    </upload>')
        elif q_type in ('repeat', 'begin_repeat'):
            lines.append(f'    <group ref="/data/{q_name}">')
            lines.append(f'      <label>{q_label}</label>')
            lines.append(f'      <repeat nodeset="/data/{q_name}">')
            sub_fields = q.get('fields') or q.get('children') or []
            if not sub_fields:
                lines.append(f'        <input ref="/data/{q_name}/name"><label>Họ và tên</label></input>')
                lines.append(f'        <input ref="/data/{q_name}/age"><label>Tuổi</label></input>')
            else:
                for sf in sub_fields:
                    sf_name = sf.get('name') or sf.get('id')
                    sf_label = sf.get('label') or sf_name
                    lines.append(f'        <input ref="/data/{q_name}/{sf_name}"><label>{sf_label}</label></input>')
            lines.append('      </repeat>')
            lines.append('    </group>')
        elif q_type in ('select_one', 'select1'):
            lines.append(f'    <select1 ref="/data/{q_name}">')
            lines.append(f'      <label>{q_label}</label>')
            for opt in q.get('options', []):
                val = opt.get('name') or opt.get('value')
                opt_lbl = opt.get('label') or val
                lines.append('      <item>')
                lines.append(f'        <label>{opt_lbl}</label>')
                lines.append(f'        <value>{val}</value>')
                lines.append('      </item>')
            lines.append('    </select1>')
        else:
            lines.append(f'    <input ref="/data/{q_name}">')
            lines.append(f'      <label>{q_label}</label>')
            if q.get('hint'):
                h_text = q['hint'] if isinstance(q['hint'], str) else q['hint'].get('vi') or q['hint'].get('en', '')
                if h_text:
                    lines.append(f'      <hint>{h_text}</hint>')
            lines.append('    </input>')

    lines.append('  </h:body>')
    lines.append('</h:html>')
    return '\n'.join(lines)


def calculate_xform_hash(xml_content: str) -> str:
    """Calculate MD5 hash of XForm as required by OpenRosa protocol."""
    return f"md5:{hashlib.md5(xml_content.encode('utf-8')).hexdigest()}"


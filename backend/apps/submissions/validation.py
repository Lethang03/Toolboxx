from rest_framework import serializers


def _questions(schema):
    return schema.get('questions', []) if isinstance(schema, dict) else []


def validate_location(location):
    if location is None:
        return
    if not isinstance(location, dict):
        raise serializers.ValidationError({'location': 'Location must be an object.'})
    lat, lng = location.get('latitude'), location.get('longitude')
    if not isinstance(lat, (int, float)) or not -90 <= lat <= 90:
        raise serializers.ValidationError({'location': 'Latitude must be between -90 and 90.'})
    if not isinstance(lng, (int, float)) or not -180 <= lng <= 180:
        raise serializers.ValidationError({'location': 'Longitude must be between -180 and 180.'})


METADATA_NAMES = {
    'start', 'end', 'today', 'deviceid', 'imei', 'phonenumber',
    'username', 'email', 'simserial', 'subscriberid', 'audit',
    'meta', 'instanceID', 'formhub', '__version__'
}


def validate_answers(schema, answers, allowed_attachment_ids=None):
    if not isinstance(answers, dict):
        raise serializers.ValidationError({'data': 'Answers must be an object.'})
    questions = _questions(schema)
    known = {q.get('name') or q.get('id'): q for q in questions if q.get('name') or q.get('id')}
    
    metadata_fields = schema.get('metadata', []) if isinstance(schema, dict) else []
    metadata_names = {m.get('name') for m in metadata_fields if isinstance(m, dict) and m.get('name')}
    allowed_meta = METADATA_NAMES | metadata_names
    
    unknown = set(answers) - set(known) - allowed_meta
    if unknown:
        raise serializers.ValidationError({'data': f'Unknown question names: {sorted(unknown)}'})
    errors = {}
    for name, q in known.items():
        value = answers.get(name)
        qtype = str(q.get('type', 'text')).lower()
        required = q.get('required') is True or str(q.get('required', '')).lower() == 'yes'
        if required and (value is None or value == '' or value == []):
            errors[name] = 'This field is required.'
            continue
        if value is None or value == '':
            continue
        if qtype in ('integer', 'number') and (not isinstance(value, int) or isinstance(value, bool)):
            errors[name] = 'Expected an integer.'
        elif qtype in ('decimal', 'calculate') and not isinstance(value, (int, float)):
            errors[name] = 'Expected a number.'
        elif qtype in ('select_multiple', 'select multiple') and not isinstance(value, list):
            errors[name] = 'Expected a list of choices.'
        elif qtype in ('repeat', 'begin_repeat', 'repeat_group'):
            if not isinstance(value, list) or any(not isinstance(row, dict) for row in value):
                errors[name] = 'Repeat answers must be an ordered list of objects.'
            elif q.get('children') or q.get('questions'):
                children = q.get('children') or q.get('questions')
                for index, row in enumerate(value):
                    try:
                        validate_answers({'questions': children}, row)
                    except serializers.ValidationError as exc:
                        errors[f'{name}[{index}]'] = exc.detail
        elif qtype in ('group', 'begin_group'):
            if not isinstance(value, dict):
                errors[name] = 'Group answers must be an object.'
            elif q.get('children') or q.get('questions'):
                try:
                    validate_answers({'questions': q.get('children') or q.get('questions')}, value)
                except serializers.ValidationError as exc:
                    errors[name] = exc.detail
        elif qtype in ('image', 'audio', 'video', 'file'):
            if not isinstance(value, dict):
                errors[name] = 'Media answers must be an attachment reference.'
            elif value.get('attachmentId'):
                if str(value['attachmentId']) not in set(allowed_attachment_ids or []):
                    errors[name] = 'Attachment does not belong to this submission.'
            elif value.get('uploadPending') is not True or not value.get('name'):
                errors[name] = 'Media answer is not a valid pending upload.'
        elif qtype in ('geopoint', 'gps'):
            try:
                validate_location(value)
            except serializers.ValidationError as exc:
                errors[name] = exc.detail
        options = q.get('options') or q.get('choices')
        if options and qtype.startswith('select'):
            allowed = {str(o.get('value', o.get('name'))) if isinstance(o, dict) else str(o) for o in options}
            selected = value if isinstance(value, list) else [value]
            if any(str(item) not in allowed for item in selected):
                errors[name] = 'Contains an invalid choice.'
    if errors:
        raise serializers.ValidationError({'data': errors})
